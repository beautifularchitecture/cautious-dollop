# Kuya

A product scanner for food and cosmetics sold in Australia and India. Anyone with the address can use it. Scan a barcode or type the first letters of a name, and see a score out of 100, the reasons for it, and your allergens.

It is for information only, not medical advice. The ingredient ratings are a draft that no expert has reviewed.

| Part | Where |
|---|---|
| Scoring, barcodes, allergens (shared) | `packages/core` |
| Website, iPhone and Android app (one codebase) | `apps/mobile` |
| API on Cloudflare Workers, database on Neon | `apps/api` |
| Data preparation, preview build | `tools` |
| Documents | [`doc`](doc/README.md) |

## Run it on your computer

Needs [Node.js](https://nodejs.org) 22 or newer. Nothing is deployed and no accounts are needed. In this folder:

```bash
npm install
```

```bash
npm start
```

Then open http://localhost:8787. The first start loads the products and builds the website, so it takes longer. Without the `data` folder from the download package, it first fetches about 1.6 GB from Open Food Facts.

To open it on your phone over the same Wi-Fi, use this instead. It prints the address and an invite code.

```bash
npm run start:wifi
```

The address starts with `https`, because phones allow the live camera only there. Your computer makes its own certificate, so the phone warns that the connection isn't private the first time. For this address only, tap Show Details or Advanced, then continue. If your computer asks whether Node.js may accept connections, allow it on private networks.

Products you add are kept in `apps/api/.data`. To refresh the product data, delete `apps/api/.data/loaded` and the `data` folder, then start again.

Checks: `npm test` and `npm run typecheck`.

To put it online, follow [doc/deploy.md](doc/deploy.md).

## Working on it with AI

Claude Code, GitHub Copilot and OpenCode share the same instructions, skills and agents. See [doc/ai-tools.md](doc/ai-tools.md).

## Data

Product data comes from [Open Food Facts](https://world.openfoodfacts.org) and [Open Beauty Facts](https://world.openbeautyfacts.org) under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). Photos are under Creative Commons Attribution ShareAlike. `packages/core/data` is derived from the same sources and carries the same licence.
