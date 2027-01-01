# Data sources

| Source | Used for | Licence |
|---|---|---|
| Open Food Facts | Food | Database: ODbL. Photos: CC BY-SA |
| Open Beauty Facts | Cosmetics | Same |
| Open Food Facts additive list | Additive names, purposes, EFSA findings | ODbL |
| The group | Missing products and details | Kept in our database |

## Coverage, measured on the exports of late December 2026

| | Australia | India |
|---|---|---|
| Foods listed | 87,734 | 27,149 |
| With a name, nutrition and ingredients | 12,996 | 5,804 |
| With a name and nutrition, no ingredients | 40,911 | 2,767 |
| With a photo | 54,616 | 20,912 |
| Cosmetics listed | 2,065 | 2,635 |

So **many Australian products will show "nutrition only"**, and local cosmetics coverage is thin. Popular products are better covered than these averages. What matters in practice is how many products from your own kitchen are found; that test comes after going online.

The import keeps foods sold in Australia or India that have nutrition or ingredients, and all cosmetics: about 110,000 products.

## Rules we follow

- At most 12 live lookups a minute; their limit is 15
- No search-as-you-type against their service: search uses our own copy
- We identify the app as Kuya. They would like a contact address; set `CONTACT` if you want to give one. None is sent by default
- Source and licence are shown on every product

ODbL asks that an adapted database that is used publicly be shared under the same licence. **Kuya is now open to anyone with the address, so this may apply.** The simplest answer is to offer our product table as a download, and to send added products to Open Food Facts. Not done yet.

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
