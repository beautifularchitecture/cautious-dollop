# Technical design

One TypeScript codebase. One Expo app makes the website now, and the Android and iPhone apps later. One Cloudflare Worker serves the website and the API. Neon holds the database.

```mermaid
flowchart LR
  W[Website in Chrome or Safari] --> CF
  A[Android app, later] --> CF
  I[iPhone app, later] --> CF
  CF[Cloudflare Worker<br/>website + API] --> N[(Neon PostgreSQL<br/>products)]
  CF -- barcode we don't have --> OFF[Open Food Facts<br/>Open Beauty Facts]
  IMP[Import command<br/>run monthly] --> N
  OFF -. full export .-> IMP
```

## Choices

| Part | Choice | Why |
|---|---|---|
| App | Expo 58, React Native Web | Website, Android and iPhone from one codebase |
| Scanning | `expo-camera`, with the ZXing reader served from our own site | iPhone browsers have no barcode reader of their own |
| API | Hono on Cloudflare Workers | Small, free at this size |
| Database | Neon PostgreSQL | Free plan is enough, and PostgreSQL does partial-word and misspelling search without another service |
| Instead of Cloudflare D1 | – | D1 would also fit. It lacks trigram matching, which misspelling search uses |
| Infrastructure as code | `apps/api/wrangler.jsonc` and `apps/api/schema.sql` | One Worker and one database do not justify Terraform |
| Sign-in | None. `OPEN` in the Worker settings; invite codes if it is removed | The owner wants it open |

## Code

```
packages/core   scoring, barcodes, ingredients, allergens, ratings. No network or storage.
apps/api        app.ts routes, db.ts queries, upstream.ts Open Food Facts, worker.ts Cloudflare,
                local.ts same service on a computer, import.ts product import
apps/mobile     screens, device storage, API client; demo.ts replaces the API in the preview
tools           builds rating data and the preview
```

## Data

`product` has one row per barcode: a few columns for search, and a `record` holding the facts as JSON. **The result is always worked out from the record**, so changing a rating changes every product at once. The stored `score` is used only to pick better products, and refreshes at the next import.

`missing` remembers unknown barcodes for a day. `upstream_use` counts requests to Open Food Facts per minute.

2D codes (GS1 DataMatrix, GS1 QR and GS1 web addresses) are read by `readScan` in `packages/core/src/barcode.ts`. Only the product number is looked up. The date belongs to one pack, so it is shown once and never stored or sent; batch and serial numbers are ignored. Other square codes, such as advertising, are skipped.

Barcodes are text, always 14 digits. Products we add are marked `edited`, and imports never overwrite them.

## API

All under `/v1`. No sign-in while `OPEN` is set; otherwise `Authorization: Bearer <invite code>`.

| Request | Result |
|---|---|
| `GET /session` | 200, or 401 if a code is needed |
| `GET /products/{barcode}` | 200 product; 202 still looking; 400 incomplete; 404 unknown; 422 shop code |
| `GET /products/{barcode}/alternatives?country=` | Up to five, at least 15 points better |
| `GET /search?q=&kind=&country=&limit=&offset=` | Products, and whether spelling was corrected |
| `POST /labels` | Fields read from a label photo; 429 over the limit |
| `POST /products` | 201 saved; 400 impossible or incomplete; 409 already complete; 429 daily limit |

## Reading ingredients

Additives are matched only by exact code or exact name, never by resemblance: a missed one is better than a wrong one. Allergens are the union of what the source declares and what we read. "May contain" sentences are separated first.

Products without a category are classified from their name (drink, fat, food), and the result says so.

## Reading label photos

The browser shrinks the photo and strips its stored location, then `POST /v1/labels` passes it to a vision model on Cloudflare Workers AI (`apps/api/src/label.ts`). The model only copies what is printed. Our own code (`packages/core/src/label.ts`) picks the 100 g column and drops anything doubtful:

- the chosen column must say 100 g or 100 ml and hold no percentages;
- where the serving size is printed, both columns must agree with it, which catches swapped headings;
- an unclear cell is left empty, and a list with more than five unclear words is refused;
- the energy figure is compared with fat, carbohydrate and protein, and a mismatch gives a warning.

Limits: 6 photos a minute per visitor and 400 a day in total, to stay inside the free allowance (about 12 of 10,000 daily units each).

Reading on the phone itself (Tesseract) was tried first and dropped: on 35 real nutrition photos it filled in 22 wrong figures and 18 right ones.

## Privacy and security

- Allergens, history and favourites stay in the browser or phone. Clearing site data erases them.
- Barcode pictures never leave the device. Label photos are sent to be read and are not stored by Kuya.
- The database stores products only. Opening Kuya and looking up a product are written to Cloudflare's logs with the IP address, item code and product details (name, brand, size, type, category, score, number of additives, allergens in the product), for the owner. A person's own allergen choices are never part of it. Cloudflare deletes them after a few days. Searches, allergens and favourites are not logged. The app does not mention the log; that is the owner's decision.
- If invite codes are on, they are compared in constant time and kept as Cloudflare secrets. There is no lockout after wrong guesses, so codes must be long.
- Product text is always shown as text, never as markup.
- Anyone can add products. They cannot change existing details, 200 additions a day is the limit, and the page says "not checked". A wrong entry has to be removed in the database by hand.
- There is no limit per visitor on searches, so heavy use could exhaust the free allowances.
