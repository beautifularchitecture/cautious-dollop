# Testing

```bash
npm test
```

```bash
npm run typecheck
```

71 automated tests cover barcodes and 2D codes; every worked example in [scoring.md](scoring.md); scoring rules on 20,000 random products; additive and allergen reading; search; lookup; the Open Food Facts limit; and adding products. API tests run against a real PostgreSQL inside the test.

Checked by script in Chromium at iPhone size, with a simulated camera showing a real barcode: invite code, live scan, photo scan, search suggestions, misspelling, allergen alert, additives, favourites, adding a product, dark appearance. The same checks passed on the live site, as did live lookups of products missing from our database. A shorter version is in the repository: start Kuya, then run `npm run check:browser`. The camera and photo checks are not in it yet.

## Label photos, tested on real packs

74 photos that people took for Open Food Facts (Australia and India). Of 220 nutrition figures compared, 186 matched the database. Most of the other 34 were checked by eye, and in those the photo was read correctly and the database was older than the pack. Three of 35 tables were refused as doubtful. This set was also used to improve the checks, so expect somewhat worse results on new photos.

Ingredient lists that run off the edge of the photo are the main weakness: the model may guess at the cut words. The app warns when it suspects this.

## Not tested yet

- 2D codes on real packs. Tests used generated codes: GS1 DataMatrix, GS1 QR and web address, by photo and simulated camera, including a pack with a shop barcode and an advertising QR code beside the right one
- **A real iPhone or Android phone**, including Safari. The simulated camera is easier than a curved tin in poor light
- How it behaves near Cloudflare's 10 ms processing limit when several people use it at once
- Accuracy of allergen reading on a large hand-checked set of labels
- Screen readers

## Rules that must always hold

- A score is a whole number from 0 to 100, or absent
- More sugar or salt, or another additive, never raises a score
- A high-concern additive means 49 or less
- Missing ingredients never make an allergen result more reassuring
