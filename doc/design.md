# Technical design

## Summary

One TypeScript codebase. One React Native (Expo) app produces the iPhone and Android versions; Next.js serves the website; a single API owns data and scoring. PostgreSQL stores and searches everything. It runs on AWS, described in Terraform.

```mermaid
flowchart LR
  subgraph Clients
    M[iPhone and Android<br/>Expo]
    W[Website<br/>Next.js]
    A[Admin<br/>Next.js]
  end
  CDN[CloudFront + WAF]
  API[API<br/>Fastify]
  WK[Worker]
  DB[(PostgreSQL)]
  S3[(S3<br/>images, exports)]
  Q[[SQS]]
  ID[Cognito]
  OFF[Open Food Facts<br/>Open Beauty Facts<br/>USDA]

  M --> CDN
  W --> CDN
  A --> CDN
  CDN --> API
  M -.sign in.-> ID
  W -.sign in.-> ID
  API --> DB
  API --> Q
  API --> S3
  Q --> WK
  WK --> DB
  WK --> S3
  WK <--> OFF
```

## Stack

Versions are those published on 1 January 2027. Pin exact versions when M0 starts.

| Layer | Choice | Why | Rejected |
|---|---|---|---|
| Language | TypeScript, Node.js 26 LTS | Types and validation shared from database to phone | Separate languages per platform |
| Repository | pnpm workspaces, Turborepo | One change can update the API and every client | Several repositories |
| Mobile | Expo SDK 58 (React Native 0.88), Expo Router | One app for two stores; camera scanning built in; store builds without owning a Mac | Swift + Kotlin: two apps to maintain. Flutter: no code shared with the web |
| Scanning | `expo-camera` | Supports EAN and UPC, no licence fee. Kept behind an interface in case a paid scanner is needed | Paid scanners: only if M0 shows poor reading |
| Web | Next.js 16 | Server-rendered product pages that search engines can index | Expo for web: weaker for public pages |
| Web scanning | Browser `BarcodeDetector`, with a WebAssembly fallback | Browser support is uneven | – |
| API | Fastify 5, Zod, OpenAPI generated from schemas | Mature, quick; one definition gives validation, types and documentation | GraphQL: no need for it with three known clients |
| Database | PostgreSQL 17 or newer, Drizzle ORM | Relational data with transactions; JSON for raw records | DynamoDB: poor fit for search and rescoring |
| Search | PostgreSQL full-text and `pg_trgm` | Nothing extra to run or synchronise | OpenSearch: see trigger below |
| Background work | SQS and a worker on the same code | Simple, retries, dead-letter queue | Workflow engines |
| Sign-in | Amazon Cognito | Apple, Google and email codes; no passwords to hold | Building our own |
| Hosting | AWS: ECS Fargate, RDS, S3, CloudFront | Predictable containers, one provider | Kubernetes: unjustified at this size |
| Infrastructure as code | Terraform | Widely known, clear plans | CDK, clicking in a console |

Interface components are **not** shared between web and mobile. They share types, the API client, text, design tokens and allergen matching. Sharing screens usually costs more than it saves.

## Repository layout

```
apps/
  mobile/        Expo app
  web/           public website
  admin/         internal review tool
  api/           Fastify service
  worker/        import, rescoring, photo reading, upstream contributions
packages/
  scoring/       pure functions, no I/O
  matching/      allergen and diet matching, runs on clients
  barcode/       GTIN parsing, check digits
  contracts/     Zod schemas, generated OpenAPI and client
  db/            schema, migrations
  tokens/        colours, type, spacing
  i18n/          translations
infra/           Terraform
doc/
```

Import rule, enforced by lint: `scoring`, `matching` and `barcode` import nothing from `apps` or `db`.

## Main flows

### Scan

```mermaid
sequenceDiagram
  participant P as Phone
  participant L as Local store
  participant C as CloudFront
  participant A as API
  participant D as PostgreSQL
  participant O as Open Food Facts
  P->>P: read code, verify check digit
  P->>L: saved copy?
  L-->>P: show immediately if present
  P->>C: GET /v1/products/{gtin}?country=XX
  C->>A: if not cached
  A->>D: product + current score
  alt found
    D-->>A: product
    A-->>P: 200
  else not in our database
    A->>O: lookup within the 12/min budget
    alt obtained
      A->>D: store, score
      A-->>P: 200
    else no budget left
      A-->>P: 202, retry after N seconds
    else unknown everywhere
      A-->>P: 404, offer to add
    end
  end
  P->>P: compare with allergen profile, on device
```

Product responses contain nothing personal, so they can be cached for everyone (10 minutes, serving a stale copy while refreshing). Hiding an incorrect product also clears the cache.

### Import

1. Download the export to S3, keeping the original file.
2. Stream it into a staging table; reject rows with invalid barcodes.
3. Normalise units, convert sodium to salt, identify ingredients and additives.
4. Merge by field priority (see [data-sources.md](data-sources.md)).
5. Score changed products and write the new values.
6. Stop and alert if the product count falls by more than 2% or over 5% of products change band. Nothing goes live in that case.

Keep only products relevant to the launch countries in the searchable set. Everything else remains reachable by barcode.

### Rescoring

Scores are stored by `(product, rules_version)`. A new version is calculated alongside the live one, then one setting switches over. Returning to the previous version is the same switch.

### Contribution

Photos upload directly to S3 through a short-lived signed address. The worker strips location data, checks the content, and reads the text. The contributor confirms it, plausibility checks run, and it goes to review. The text-reading service (cloud OCR or a vision model) is chosen in M6 by testing on 200 real labels. Its output is always a draft, never published directly.

## Ingredient recognition

The hardest logic in the product, and where mistakes matter most.

1. Normalise characters and case; keep the original text.
2. Split on separators, respecting brackets, percentages and nesting.
3. Separate "may contain" statements first, so they never count as ingredients.
4. Look up exact names, then known synonyms, in the label's language.
5. Recognise additive codes in all forms: `E 322`, `E322i`, `INS 322`, `322`.
6. Keep unrecognised items visible and queue frequent ones for staff.

Fuzzy matching is **never** used to assign an additive, allergen or hazard. An unrecognised ingredient is acceptable; a wrongly recognised one is not.

Allergens come from the union of the source's allergen field and our own reading of the ingredients. If either reports one, we show it.

## Search

A weighted text index over brand, name and category, plus trigram similarity for spelling. Suggestions use a smaller table of popular names.

Move to a dedicated search engine only if the 95th percentile stays above 300 ms after tuning, or relevance tests in [testing.md](testing.md) fail. Search sits behind one interface, so this stays contained.

## On the device

- **SQLite:** history, favourites, saved results, queue of pending scans
- **Encrypted storage:** sign-in tokens
- **Profile:** in SQLite, excluded from analytics and crash reports
- Saved results show their age. After 30 days offline they carry a warning, because recipes change
- Sync: each item has an ID and a change time; latest change wins; deletions are kept as markers for 90 days

## Failure behaviour

| Failure | Result |
|---|---|
| OFF unavailable | No effect on known products; unknown ones return "still looking" |
| Database unavailable | Cached products still served; others say "unavailable" |
| Queue backlog | Contributions delayed; scanning unaffected |
| Import faulty | Blocked by checks; yesterday's data stays live |
| Old app version | API version 1 stays compatible; a minimum-version setting can require an update |

## Decisions

| # | Decision | Consequence to accept |
|---|---|---|
| 1 | Own copy of product data, not live calls to OFF | We run an import, and must publish our adapted database |
| 2 | Score on the server only | No new scores offline; no disagreement between platforms |
| 3 | Match allergens on the device | Filters must run on the client or receive allergens for one request, unlogged |
| 4 | Start with PostgreSQL search | May need replacing at scale |
| 5 | One API, one worker, not microservices | Both deploy together |
| 6 | No Redis at launch | CDN and database must suffice; shared limits are held in PostgreSQL |
| 7 | Separate schemas by licence | Some queries cross schemas; the legal boundary stays visible |

For decision 3: the "hide my allergens" search filter sends the selected allergens in the request body, not the address, with no account attached, and is excluded from logs.
