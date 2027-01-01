-- Kuya database. Safe to run more than once.
create extension if not exists pg_trgm;

create table if not exists product (
  gtin         text primary key check (gtin ~ '^[0-9]{14}$'),
  kind         text not null check (kind in ('food', 'cosmetic')),
  name         text not null,
  search       text not null,             -- ' ' + lower-case, unaccented brand and name
  category     text,                      -- most specific category, used for alternatives
  countries    text[] not null default '{}',
  popularity   integer not null default 0,
  score        smallint check (score between 0 and 100),
  method       text not null,             -- scoring method that produced `score`
  record       jsonb not null,            -- ProductRecord; the full result is worked out from it
  edited       boolean not null default false,  -- added or completed by us: imports must not overwrite it
  updated_at   timestamptz not null default now()
);
create index if not exists product_search on product using gin (search gin_trgm_ops);
create index if not exists product_category on product (category, score desc) where score is not null;

-- Barcodes that no source knows, so that we do not keep asking.
create table if not exists missing (
  gtin       text primary key,
  checked_at timestamptz not null default now()
);

-- Requests to Open Food Facts in each minute. Their limit is 15.
create table if not exists upstream_use (
  minute timestamptz primary key,
  used   integer not null
);

-- How often something limited was used each day, such as reading label photos.
create table if not exists daily_use (
  day  date not null,
  what text not null,
  used integer not null,
  primary key (day, what)
);
