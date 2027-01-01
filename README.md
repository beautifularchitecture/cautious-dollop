# Kuya

A private product scanner for food and cosmetics, for a small group in Australia and India. Scan a barcode or type the first letters of a name, and see a score out of 100, the reasons for it, and your allergens.

It is for information only, not medical advice. The ingredient ratings are a draft that no expert has reviewed.

| Part | Where |
|---|---|
| Scoring, barcodes, allergens (shared) | `packages/core` |
| Website, iPhone and Android app (one codebase) | `apps/mobile` |
| API on Cloudflare Workers, database on Neon | `apps/api` |
| Data preparation, preview build | `tools` |
| Documents | [`doc`](doc/README.md) |

## Run it on your computer

Needs Node.js 22 or newer. No accounts needed.

```bash
npm install
```

Load products (streams about 1.6 GB from Open Food Facts, keeps about 130 MB):

```bash
npm run import --workspace @kuya/api
```

```bash
npm run build:web
```

```bash
npm run dev:api
```

Then open http://localhost:8787. Checks: `npm test` and `npm run typecheck`.

To put it online, follow [doc/deploy.md](doc/deploy.md).

## Data

Product data comes from [Open Food Facts](https://world.openfoodfacts.org) and [Open Beauty Facts](https://world.openbeautyfacts.org) under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). Photos are under Creative Commons Attribution ShareAlike. `packages/core/data` is derived from the same sources and carries the same licence.
