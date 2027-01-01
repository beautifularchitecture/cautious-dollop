# Testing

```bash
npm test
```

```bash
npm run typecheck
```

47 automated tests cover barcodes; every worked example in [scoring.md](scoring.md); scoring rules on 20,000 random products; additive and allergen reading; search; lookup; the Open Food Facts limit; and adding products. API tests run against a real PostgreSQL inside the test.

Checked by script in Chromium at iPhone size, with a simulated camera showing a real barcode: invite code, live scan, photo scan, search suggestions, misspelling, allergen alert, additives, favourites, adding a product, dark appearance. The same checks passed on the live site, as did live lookups of products missing from our database. These scripts are not in the repository yet.

## Not tested yet

- **A real iPhone or Android phone**, including Safari. The simulated camera is easier than a curved tin in poor light
- How it behaves near Cloudflare's 10 ms processing limit when several people use it at once
- Accuracy of allergen reading on a large hand-checked set of labels
- Screen readers

## Rules that must always hold

- A score is a whole number from 0 to 100, or absent
- More sugar or salt, or another additive, never raises a score
- A high-concern additive means 49 or less
- Missing ingredients never make an allergen result more reassuring
