# Specification

State: ✅ built and tested, ◻ not built.

## Scan

- ✅ Live camera: EAN-13, EAN-8, UPC-A, UPC-E
- ✅ Two matching reads in a row before accepting, and the check digit is verified
- ✅ The square 2D codes on newer packs, such as Woolworths meat: the product is found from the number inside, and the use-by or best-before date is shown when the code has one
- ✅ Photo of a barcode (web), or typing the number
- ✅ Codes printed by a shop are recognised and explained
- ✅ Refused camera permission leaves photo and typing available

## Search

- ✅ Suggestions appear from the second letter, as you type
- ✅ Any word order: "haz acme" finds "Acme Chocolate Hazelnut Spread"
- ✅ Exact name first, then products from Australia and India, then scored ones, then by popularity. Score value never affects order
- ✅ Accents, capitals and apostrophes ignored; spelling mistakes tolerated when there is little or no match
- ✅ Filters: food or cosmetic, and country
- ✅ A barcode typed into search opens the product
- ◻ Filter by score, category or allergens

## Product

Order on screen: identity, allergen alert, score, reasons, nutrients, additives or ingredients, better products, allergens, printed ingredients, source.

| State | When | Shown |
|---|---|---|
| Scored | Nutrition and ingredients known | Score and reasons |
| Nutrition only | No ingredient list | Nutrition figure labelled as such, no score, invitation to add the rest |
| Ingredients only | No usable nutrition | Additives and allergens, no score |
| Not scored | Alcohol, supplements, infant formula | Facts and the reason |
| Figures look wrong | Impossible nutrition values | No score, with the reason |
| Not found | No source has it | Add it |
| Still looking, offline | Busy or no connection | Said plainly, never worded as "not found" |

## Allergens

- ✅ 14 allergens, covering the Australian, Indian and European lists (the legal lists still need checking against current law)
- ✅ "Contains" and "May contain" on the user's list come before the score
- ✅ If nothing matches: "None of your allergens are listed in our data. That isn't a guarantee."
- ✅ If ingredients are missing: "Check the pack", with no reassurance
- ✅ Matching happens on the device. Choices never affect the score
- ◻ Separate choices for each nut, vegetarian and vegan alerts

## Everything else

- ✅ History and favourites on the device, readable when offline once the page is open
- ✅ Add a missing product or complete one; impossible figures are refused; declared allergens are kept
- ✅ Open to anyone with the address. Invite codes can be switched back on
- ✅ Visitors can fill in missing details but not change existing ones; at most 200 additions a day; added products say "not checked"
- ✅ Every additive and cosmetic ingredient has a coloured badge in words: high risk (red), moderate (orange), low (yellow), no known risk (green), not rated (grey). Highest risk first, with a count of each at the top
- ✅ Light and dark appearance
- ◻ Opening the website itself with no connection
- ✅ Fill in ingredients and nutrition from photos of the label (website). A person must confirm before saving; unclear words are marked and must be replaced
- ✅ Product pictures open large when tapped
- ◻ Sync between devices, other languages
