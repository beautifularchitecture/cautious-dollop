# Data model

PostgreSQL. Schemas follow licence and sensitivity, not convenience.

| Schema | Contents | Licence or sensitivity |
|---|---|---|
| `catalog` | Products, ingredients as read, images | Open (ODbL) |
| `rules` | Ratings, sources, rule versions | Ours |
| `score` | Calculated scores | To confirm with a lawyer |
| `contrib` | Submissions, reports, reviews | Internal until accepted |
| `usr` | Accounts, synced history and profile | Personal, some of it health data |
| `ops` | Import runs, audit log, settings | Internal |

```mermaid
erDiagram
  PRODUCT ||--o{ PRODUCT_SOURCE : "built from"
  PRODUCT ||--o| NUTRITION : has
  PRODUCT ||--o{ PRODUCT_INGREDIENT : lists
  PRODUCT ||--o{ PRODUCT_ALLERGEN : declares
  PRODUCT ||--o{ PRODUCT_SCORE : "scored as"
  SUBSTANCE ||--o{ PRODUCT_INGREDIENT : identifies
  SUBSTANCE ||--o{ SUBSTANCE_NAME : "known as"
  SUBSTANCE ||--o{ RATING : rated
  RATING ||--o{ RATING_SOURCE : cites
  RULES_VERSION ||--o{ RATING : contains
  RULES_VERSION ||--o{ PRODUCT_SCORE : produced
  USER ||--o{ HISTORY_ITEM : keeps
  USER ||--o| PROFILE : "may sync"
  PRODUCT ||--o{ SUBMISSION : receives
```

## Barcodes

Stored as `gtin`: text, always 14 digits, padded on the left with zeros.

- EAN-13, EAN-8 and UPC-A are padded. UPC-E is expanded to UPC-A first.
- Never stored as a number: leading zeros matter.
- Check digit verified on entry.
- Shop-internal codes (EAN-13 starting 02 or 20–29) are rejected before lookup.

## Core tables

Outline for M1, not final migrations.

```sql
create table catalog.product (
  id              uuid primary key,
  gtin            text not null check (gtin ~ '^[0-9]{14}$'),
  country         text not null default 'world',   -- recipe variant
  kind            text not null check (kind in ('food','cosmetic')),
  name            text,
  brand           text,
  quantity_text   text,
  category_id     text,
  score_group     text check (score_group in
                    ('general','fat','beverage','water','excluded','leave_on','rinse_off')),
  excluded_reason text,
  is_cheese       boolean not null default false,
  is_red_meat     boolean not null default false,
  ingredients_raw text,
  ingredients_lang text,
  nova            smallint check (nova between 1 and 4),
  labels          text[] not null default '{}',
  status          text not null default 'live' check (status in ('live','unreviewed','hidden')),
  popularity      integer not null default 0,
  source_updated_at timestamptz,
  updated_at      timestamptz not null default now(),
  search          tsvector,
  unique (gtin, country)
);
create index on catalog.product using gin (search);
create index on catalog.product using gin (name gin_trgm_ops);
create index on catalog.product (category_id, kind);

-- One row per source record; the merged product can always be rebuilt.
create table catalog.product_source (
  product_id  uuid not null references catalog.product,
  source      text not null,        -- off, obf, usda, contribution, staff
  source_ref  text not null,
  payload     jsonb not null,
  fetched_at  timestamptz not null,
  primary key (product_id, source, source_ref)
);

-- Per 100 g or 100 ml. Null means unknown, never zero.
create table catalog.nutrition (
  product_id      uuid primary key references catalog.product,
  basis           text not null check (basis in ('100g','100ml')),
  energy_kj       numeric, fat_g numeric, saturates_g numeric,
  carbohydrate_g  numeric, sugars_g numeric, fibre_g numeric,
  protein_g       numeric, salt_g numeric,
  fvl_percent     numeric, fvl_estimated boolean not null default false,
  serving_size    numeric,
  field_origin    jsonb not null default '{}'
);

create table catalog.product_ingredient (
  product_id   uuid not null references catalog.product,
  position     integer not null,
  parent       integer,
  raw_text     text not null,
  substance_id text,                -- null when not recognised
  percent      numeric,
  primary key (product_id, position)
);

create table catalog.product_allergen (
  product_id  uuid not null references catalog.product,
  allergen_id text not null,
  presence    text not null check (presence in ('contains','may_contain')),
  origin      text not null check (origin in ('declared','parsed','staff')),
  primary key (product_id, allergen_id, presence, origin)
);

create table rules.substance (
  id          text primary key,     -- 'additive:e250', 'inci:phenoxyethanol'
  kind        text not null check (kind in ('additive','cosmetic')),
  functions   text[] not null default '{}',
  vegan       text, vegetarian text, palm_oil text   -- yes, no, maybe
);

create table rules.rules_version (
  version      text primary key,
  formula      jsonb not null,      -- every threshold and deduction
  status       text not null check (status in ('draft','computing','live','retired')),
  approved_by  text[] not null default '{}',
  published_at timestamptz
);

create table rules.rating (
  id            uuid primary key,
  rules_version text not null references rules.rules_version,
  substance_id  text not null references rules.substance,
  context       text not null default 'any',   -- leave_on, rinse_off, a food category
  tier          smallint not null check (tier between 0 and 3),
  concerns      jsonb not null,
  reason        text not null,
  author        text not null,
  reviewer      text,
  check (reviewer is null or reviewer <> author),
  unique (rules_version, substance_id, context)
);

create table score.product_score (
  product_id    uuid not null references catalog.product,
  rules_version text not null references rules.rules_version,
  state         text not null,      -- scored, nutrition_only, ingredients_only, not_rated
  value         smallint check (value between 0 and 100),
  breakdown     jsonb not null,     -- everything needed to explain it
  input_hash    text not null,      -- skip if nothing changed
  computed_at   timestamptz not null,
  primary key (product_id, rules_version),
  check ((state = 'scored') = (value is not null))
);
```

Remaining tables: `rules.substance_name` (name, language, normalised form, unique per language and kind), `rules.rating_source` (title, publisher, year, link), `contrib.submission`, `contrib.photo`, `contrib.report`, `usr.account`, `usr.history_item`, `usr.favourite`, `usr.profile`, `usr.consent` (what, which wording, when), `ops.import_run`, `ops.audit_log` (append only), `ops.setting`.

If a substance has no category-specific rating, the `any` rating applies. If it has none at all, it is "not yet rated".

## Personal data

| Data | Kept on server | Retention |
|---|---|---|
| Email, sign-in ID | Only with an account | Until deletion, then 30 days |
| History, favourites | Only with sync | Same |
| Allergen and diet profile | Only with separate consent | Erased immediately if consent is withdrawn |
| Anonymous scan counts | Barcode, country, day, count. No device or user ID | 24 months |
| Request logs | Network address shortened, product paths kept, no profile data | 30 days |
