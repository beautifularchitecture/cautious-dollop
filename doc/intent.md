# Intent

## Problem

Food and cosmetic labels are legally complete and practically unreadable. In a shop aisle, a person has seconds to decide whether a product is high in sugar, contains something they react to, or includes an additive they would rather avoid. The information is on the pack, in small type, in specialist language, with no indication of what matters.

## What we are building

An app for iPhone and Android, and a website, where a person scans a barcode or types a product name and gets:

1. a score from 0 to 100 in plain words;
2. the reasons for that score, each traceable to a figure or a source;
3. allergens, highlighted against their own list;
4. sugar, salt, saturated fat, fibre, protein and energy, marked low, medium or high;
5. every additive or cosmetic ingredient, explained;
6. a better-scoring alternative where one exists.

Yuka is the closest reference. We share its core interaction and not its formula, text, ratings data or visual identity.

## Who it is for

| Person | Situation | What success looks like |
|---|---|---|
| Shopper in the aisle | One hand free, poor signal, comparing two jars | Answer in about two seconds, readable at arm's length |
| Parent of a child with an allergy | Checks everything, trusts nothing | Allergens are first and honest about missing data |
| Person cutting sugar or salt | Managing a habit or a doctor's advice | Sees the figure, not only a verdict |
| Person with sensitive skin | Reading a 40-item ingredient list | Problem ingredients picked out and explained |
| Researcher at home | On a laptop, comparing brands | Searches the website without an account |

## Principles

1. **Show the working.** Every score can be opened to reveal its inputs, deductions and sources.
2. **Say "we don't know".** Missing data produces no score, never a guess dressed as a score.
3. **Never say "safe".** Absence of an allergen in our data is not evidence that it is absent from the product.
4. **Brands cannot buy anything.** No paid placement, no paid score changes, no sponsored alternatives.
5. **Health details stay on the phone.** Allergy and diet settings are stored on the device unless the person chooses to sync.
6. **Useful without an account.** Scan, search and allergen alerts never require sign-up.
7. **Give back.** Product corrections go to the open databases we depend on.

## Not in scope

- Medical advice, diagnosis, or calorie and meal tracking
- Medicines, supplements, infant formula, medical foods and pet food: not scored
- Alcohol: facts shown, no score, because a number could read as an endorsement
- Price comparison, shopping, adverts
- Environmental score (possible later)

## How we will judge it

Targets are proposals to confirm once M0 produces real figures.

| Measure | Target at launch |
|---|---|
| Food scans that find a product | 80% or more in the launch country |
| Found food products with enough data to score | 75% or more |
| Cosmetic scans that find a product | 50% or more, otherwise cosmetics launches as "beta" |
| Barcode recognised to result on screen, 4G, 95th percentile | under 2 seconds |
| Crash-free sessions | 99.5% or more |
| People scanning again in week 4 | 25% or more |

**The largest risk is data coverage, not software.** A perfect app that answers "not found" gets deleted. That is why M0 tests coverage before we build anything substantial.
