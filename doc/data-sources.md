# Data sources and licences

This document is an engineering reading of the licences, not legal advice. Items marked **LEGAL** need a lawyer before launch.

## Sources

| Source | Used for | Access | Terms |
|---|---|---|---|
| Open Food Facts (OFF) | Food products, ingredients, nutrients, images | Nightly full export, daily changes, API | Database ODbL, contents DbCL, images CC BY-SA |
| Open Beauty Facts (OBF) | Cosmetic products and ingredients | Same platform | Same |
| USDA FoodData Central | US branded food, fills gaps | API (1,000 requests per hour by default), bulk files | Reported as CC0; confirm |
| OFF taxonomies | Names of additives, allergens, categories in many languages | GitHub | ODbL |
| CosIng (European Commission) | INCI names, functions, restrictions | Website | Reuse terms not confirmed. Informative only, no legal value. **LEGAL** |
| EU Regulation 1223/2009 annexes | Authoritative cosmetic bans and limits | EUR-Lex | Public law |
| EFSA, SCCS, JECFA, FDA, IARC | Evidence behind ratings | Published opinions | Cite and summarise; do not copy text |
| Our users | Missing products, corrections | In the app | Contributor agrees to ODbL and CC BY-SA |
| GS1, commercial data providers | Gap filling if coverage is poor | Paid contract | Cost and mixing terms to be negotiated. **LEGAL** |

OFF's own additive list has about 740 entries, of which about 200 carry structured EFSA evaluation data: a useful starting point for reviewers, not a substitute for them.

## How we may use the OFF API

- 15 product reads per minute per IP address; 10 searches per minute. Exceeding them risks a ban.
- Search-as-you-type against their API is forbidden.
- They ask anyone needing more than a few hundred products to use the exports.

So:

1. We import the export into our own database and serve everything from there.
2. A scan we cannot answer is looked up live, through one global limiter set to 12 requests per minute. When it is exhausted, the app says "still looking" and retries; it does not say "not found".
3. We send an identifying User-Agent naming the app and a contact address the project owner chooses.
4. Before launch we write to OFF, describe the use and agree limits.

The daily change files do not report deletions, so a full comparison runs monthly.

## Licence consequences for our design

OFF permits commercial use. Its conditions are attribution and share-alike: if we publicly use an adapted version of the database, that adapted version must be offered under the same licence. OFF's stated policy is stricter than many readings of the licence: it expects mixed data to be shared.

| What | Where it lives | Treatment |
|---|---|---|
| Imported and corrected product data | `catalog` schema | Published as an open export, ODbL |
| Contributions from users | `contrib`, then `catalog` | Open, and sent upstream |
| Our ratings, reasons, sources | `rules` schema, joined by identifier only | Kept as an independent database. **LEGAL:** confirm it is separate |
| Scores | Calculated from both | **LEGAL:** likely a produced work; plan for having to open them |
| User data | `usr` schema | Private, never mixed or exported |

If we buy commercial product data, it must sit in its own schema and **must not** be used to fill fields in `catalog`; otherwise share-alike would conflict with the contract.

Attribution appears on every product page, in the app's "About the data" screen, in the store listing, and next to each image.

## Combining sources

For one barcode, each field keeps its origin and date. Priority: staff correction, then reviewed contribution, then OFF or OBF, then USDA.

- Ingredients and allergens are always taken together from a single source. Mixing them could produce a false allergen picture.
- If two sources disagree on an allergen, show it as listed, and queue for review.
- Recipes differ by country for the same barcode; prefer the record for the user's country, and say which country it came from.

## Measuring coverage (M0)

1. Gather 300 food and 150 cosmetic barcodes per candidate country from real shops, spread over own-label, mainstream and premium. Not from OFF itself, which would bias the result.
2. Record: found, scorable, allergen data present, image present, updated in the last two years.
3. Hand-check 50 found products against the physical pack for errors.
4. Decide with the thresholds in [intent.md](intent.md).

Published counts for Open Beauty Facts conflict, so assume nothing about cosmetics until this is done.

## References

- [OFF API introduction and limits](https://openfoodfacts.github.io/openfoodfacts-server/api)
- [OFF licence guidance](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/)
- [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)
- [OBF data exports](https://world.openbeautyfacts.org/data)
- [FoodData Central API guide](https://fdc.nal.usda.gov/api-guide)
- [CosIng](https://single-market-economy.ec.europa.eu/sectors/cosmetics/cosmetic-ingredient-database_en)
- [EU fragrance allergen labelling](https://single-market-economy.ec.europa.eu/sectors/cosmetics/cosmetic-products-specific-topics/fragrance-allergens-labelling_en)
- [Nutri-Score 2023 update, Nature Food](https://www.nature.com/articles/s43016-024-00920-3)
- [Nutri-Score conditions of use](https://www.santepubliquefrance.fr/en/Nutri-Score)
- [Yuka: food rating method](https://help.yuka.io/l/en/article/ijzgfvi1jq), [cosmetic rating method](https://help.yuka.io/l/en/article/2t20ixn5y5-evualuation-cosmetic-products), [terms](https://help.yuka.io/l/en/article/nui6tegnjw-terms-conditions-ue-uk)
