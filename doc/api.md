# API

Base address `https://api.<domain>/v1`. JSON. The OpenAPI file is generated from the schemas in `packages/contracts`; this page records intent and rules.

## Endpoints

| Method and path | Purpose | Sign-in |
|---|---|---|
| `GET /products/{gtin}?country=` | Product with score | – |
| `GET /products/{gtin}/alternatives?country=` | Better-scoring products | – |
| `GET /search?q=&kind=&category=&band=&country=&cursor=` | Search | – |
| `POST /search` | Same, with allergen filter in the body | – |
| `GET /suggest?q=&country=` | Suggestions | – |
| `GET /substances/{id}` | Additive or cosmetic ingredient, with sources | – |
| `GET /reference` | Allergens, categories, bands, minimum app version | – |
| `GET /rules/current`, `GET /rules/changelog` | Scoring method, published | – |
| `POST /uploads` | Signed address for a photo | App check |
| `POST /submissions`, `GET /submissions/{id}` | Add or correct a product | App check |
| `POST /reports` | Report a problem | App check |
| `GET`, `PUT`, `DELETE /me/profile` | Synced profile | Yes |
| `POST /me/sync` | Exchange history and favourites since a cursor | Yes |
| `POST /me/export` | Export own data | Yes |
| `DELETE /me` | Delete account | Yes, recent sign-in |
| `/admin/*` | Review and rules | Staff, two-factor |

"App check" means a proof from Apple App Attest or Google Play Integrity, and a challenge on the web. It limits spam without requiring an account.

## Product

```json
{
  "gtin": "00000000000000",
  "kind": "food",
  "name": "Example diet cola",
  "brand": "Example",
  "country": "world",
  "image": { "url": "https://…", "credit": "Open Food Facts contributors, CC BY-SA" },
  "score": {
    "state": "scored",
    "value": 43,
    "band": "limited",
    "rulesVersion": "1.0.0",
    "breakdown": {
      "nutrition": {
        "value": 55,
        "points": 4,
        "components": [{ "id": "sweeteners", "points": 4, "direction": "unfavourable" }],
        "assumptions": ["fibre_missing_counted_as_zero"]
      },
      "additives": {
        "deduction": 12,
        "capped": false,
        "items": [{ "substanceId": "additive:e000", "tier": 2, "deduction": 8 }]
      }
    }
  },
  "nutrition": {
    "basis": "100ml",
    "sugars": { "value": 0, "unit": "g", "level": "low" }
  },
  "allergens": { "dataAvailable": true, "contains": [], "mayContain": [] },
  "ingredients": { "text": "…", "language": "en", "recognisedShare": 0.96, "items": [] },
  "labels": [],
  "nova": 4,
  "provenance": { "sources": ["off"], "updatedAt": "2026-11-02", "reviewed": true }
}
```

`allergens.dataAvailable` is mandatory. Clients must read it before interpreting an empty `contains`.

## Responses to a lookup

| Status | Meaning | Client shows |
|---|---|---|
| 200 | Found; see `score.state` | Result |
| 202, `Retry-After` | Still checking other sources | "Still looking", retries up to 3 times |
| 400 `invalid_barcode` | Check digit wrong | Ask to scan again |
| 404 `product_not_found` | No source has it | Offer to add it |
| 422 `in_store_code` | Shop-printed code | Explanation |
| 429, `Retry-After` | Too many requests | Waits quietly |
| 5xx | Fault | "Unavailable", retry |

Errors follow RFC 9457 and include `code`, `title` and `requestId`. The client chooses its words from `code`.

## Rules

- **Compatibility:** within `/v1`, fields are only added. Clients ignore unknown fields and treat unknown enum values as "other".
- **Limits (starting values):** 60 lookups and 30 searches a minute per address; 20 submissions a day per device.
- **Caching:** products public for 10 minutes with `ETag`; `/me` never cached.
- **Paging:** opaque cursors, 20 items by default, 50 at most.
- **Repeat safety:** `POST` requests accept an `Idempotency-Key`, so a retry cannot create duplicates.
- **Bulk access:** not through the API. The open data export serves that.
