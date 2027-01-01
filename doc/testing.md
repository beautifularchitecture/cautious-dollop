# Testing

Effort goes where errors hurt people or trust: allergens, ingredient recognition, scoring.

| Level | Covers | Tools |
|---|---|---|
| Unit | `scoring`, `matching`, `barcode`, ingredient reading | Vitest, fast-check |
| API | Every endpoint against a real PostgreSQL | Vitest, Testcontainers |
| Contract | No breaking change to `/v1` | OpenAPI comparison |
| Web end-to-end | Search, product, scan with a simulated camera | Playwright, axe |
| Mobile end-to-end | Scan through a test hook, offline, profile, deletion | Maestro |
| Load | 50 lookups and 10 searches a second for 15 minutes | k6 |
| Manual | Real packs, real phones | Checklist |

## Reference sets

Kept in the repository. They are as important as code.

| Set | Size | Must pass |
|---|---|---|
| Scoring examples | Every row in [scoring.md](scoring.md), plus each threshold just below, at, and above | 100% |
| Nutrition points compared with values published by OFF | 1,000 products with complete data | 99%, every difference explained |
| Ingredient lists labelled by hand | 300 food, 150 cosmetic | 98% of additives found; **no** false identification |
| Allergens labelled by hand | 300 products | **No** missed allergen |
| Search queries with expected results | 100 | Expected product in first five for 90% |
| Barcodes, valid and invalid | All formats, UPC-E expansion | 100% |

## Properties that must always hold

- Score is a whole number from 0 to 100, or absent
- More sugar, salt or saturated fat never raises the score
- Adding an additive never raises the score
- A rating-3 additive means 49 or less
- Changing the allergen profile never changes the score
- Removing ingredient data never turns an allergen result into something more reassuring

Each of these varies one input at a time. Protein is not in the list: because protein stops counting at 11 unfavourable points, small changes elsewhere can move the score in steps.

## Scanning on real devices

At least four phones, including an older iPhone and an inexpensive Android. Twenty products: curved tins, shiny wrappers, small tubes, creased bags, dim light. Target: 95% recognised within 2 seconds, and **no wrong number accepted**.

## Accessibility

Automated checks on every web page; by hand, VoiceOver and TalkBack for scan, result and profile; 200% text; greyscale check that bands remain distinguishable.

## Release gates

- All automated tests pass; no open fault that affects allergens or data loss
- Reference sets pass
- The nine acceptance scenarios in [spec.md](spec.md) checked on both phones and the web
- For a rules change: impact report reviewed and two approvals
- For first public launch: also the M7 checklist in [plan.md](plan.md)
