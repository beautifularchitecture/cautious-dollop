---
name: check-product
description: Find out why a product is missing, has no score, has a wrong score, or shows wrong allergens or additives in Kuya. Use when someone names a product or barcode that "doesn't work".
---

# Check a product

Look at the real data before the code. Reading the live site needs no account.

1. Find it:

   ```bash
   curl -s "https://kuya.fivehundredhours.workers.dev/v1/search?q=white%20sugar&limit=10"
   ```

2. Read the full result with its barcode:

   ```bash
   curl -s "https://kuya.fivehundredhours.workers.dev/v1/products/9300633048976"
   ```

3. Find the cause:

   | What you see | Cause | Where |
   |---|---|---|
   | 404 | Neither we nor Open Food Facts know it | The person can add it by photo |
   | 202 | Still looking; the lookup limit was reached | Try again in a minute |
   | 422 | A shop's own code, such as weighed produce | Nothing to fix |
   | `ingredients_only`, `no_data` | Nutrition figures missing or impossible; `notes` says which | The data, or `implausible` in `evaluate.ts` |
   | `nutrition_only` | No ingredient list | The data, or `staples.ts` for a plain basic |
   | `not_rated` | Alcohol, baby food or supplement, sometimes by mistake | `EXCLUDED` in `evaluate.ts` |
   | Strange score | Read `contributions`; often a per-serving figure or a typing error in the data | The data first |
   | Wrong or missing allergen | Words in `ingredientsText` | `allergens.ts` |

4. See how many products share the cause. One bad record is a data problem; many are a rule problem.
5. For a rule: write a failing test with this product's real values and a few that look alike but must not change. Then fix it and compare before and after on many real products.
6. Explain the cause in one or two plain sentences, then what changed.

Do not edit live product records unless the owner asks.
