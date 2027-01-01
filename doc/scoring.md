# Scoring

**Status: draft.** Built in `packages/core`. The ratings come from published opinions of food and cosmetic authorities, and no expert has reviewed them. That is acceptable for private use only.

Scoring is a pure function: the same facts always give the same score.

## How this compares with Yuka

| | Yuka (published method) | Ours |
|---|---|---|
| Food | 60% nutrition, 30% additives, 10% organic | Nutrition score, minus deductions for additives |
| High-risk additive | Maximum 49/100 | Maximum 49/100 |
| Organic | Raises the score | Shown, not scored: it describes farming, not nutrition |
| Cosmetics | Worst ingredient sets the band | Same principle, different values |

The subtraction model is deliberate. In a weighted model, a product with no additives collects those points however unhealthy it is, so plain sugar would collect 30 points before its nutrition is even considered. Here, "no additives" adds nothing, and the explanation reads like a receipt: *Nutrition 55, additives −12, score 43.*

## Bands

| Score | Word | Shape |
|---|---|---|
| 75–100 | Great | Full circle |
| 50–74 | Good | Three-quarter circle |
| 25–49 | Limited | Half circle |
| 0–24 | Poor | Quarter circle |

## Food

### Step 1: nutrition points

We use the point tables of the 2023 revision of the Nutri-Score algorithm because they are public and peer-reviewed. Nutri-Score is a registered trademark: we **do not** display its name, letter or logo as our score.

Values per 100 g, or 100 ml for drinks. One point for each threshold exceeded.

| Component | Foods | Drinks |
|---|---|---|
| Energy, kJ | 335, 670, 1005 … 3350 (steps of 335; max 10) | 30, 90, 150, 210, 240, 270, 300, 330, 360, 390 |
| Sugars, g | 3.4, 6.8, 10, 14, 17, 20, 24, 27, 31, 34, 37, 41, 44, 48, 51 | 0.5, 2, 3.5, 5, 6, 7, 8, 9, 10, 11 |
| Saturated fat, g | 1, 2 … 10 | same |
| Salt, g | 0.2, 0.4 … 4.0 (max 20) | same |
| Sweeteners present | – | 4 points |
| *Minus* fruit, vegetables, legumes, % | over 40: 1, over 60: 2, over 80: 5 | over 40: 2, over 60: 4, over 80: 6 |
| *Minus* fibre, g | 3.0, 4.1, 5.2, 6.3, 7.4 | same |
| *Minus* protein, g | 2.4, 4.8, 7.2, 9.6, 12, 14, 17 | 1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3.0 |

Special cases:

- **Fats, oils, nuts, seeds:** energy is replaced by energy from saturates (saturates × 37; steps of 120 kJ to 1200), and saturates by saturates as % of fat (10, 16, 22 … 64, counted at "equal or above").
- **Protein** counts only if unfavourable points are below 11 (below 7 for fats, oils, nuts, seeds). It always counts for cheese and drinks.
- **Red meat:** protein limited to 2 points.
- **Drinks** include milk and plant-based drinks.
- **Water:** nutrition score 100.

These values were read from the Open Food Facts implementation and still need checking against the official Santé publique France document. Our code was written separately, not copied.

### Step 2: convert points to 0–100

Straight lines between these anchors, clamped at the ends, rounded to a whole number.

| Type | points → nutrition score |
|---|---|
| General food | −6→100, 0→80, 2→65, 10→45, 18→25, 40→0 |
| Fats, oils, nuts, seeds | −10→100, −6→80, 2→65, 10→45, 18→25, 30→0 |
| Drinks other than water | −4→79, 2→65, 6→45, 9→25, 18→0 |

### Step 3: deduct for additives

| Rating | Meaning | Deduction |
|---|---|---|
| 0 | No known concern at permitted use | 0 |
| 1 | Low: minor or uncertain evidence, or affects sensitive people | 2 |
| 2 | Moderate: an authority notes likely intake above its guideline, or credible evidence of harm | 8 |
| 3 | High: recognised hazard, or withdrawn by a major authority | 20, and score cannot exceed 49 |

Total deduction is at most 40. Score is never below 0. An unrated additive is shown as "not yet rated", and deducts nothing.

Doses are not printed on packs, so a rating reflects *presence*. The explanation says so.

### Required data

Energy, sugars, saturated fat, salt (and total fat for the fats group), a category, and an ingredient list. If any is missing, there is no score. If only the ingredient list is missing, the nutrition figure is shown on its own, labelled "nutrition only". Two exceptions:

- missing **fibre** counts as 0 and is disclosed;
- **fruit and vegetable %** is estimated from the product type for juices, fruit, vegetables and legumes, and the page says so.

Water does not need an ingredient list.

Neither do plain basics: sugar, salt, honey, rice, oats, flour and eggs (`packages/core/src/staples.ts`). The whole name must match once the brand and words such as "raw" or "organic" are removed, so mixtures and flavoured products are left out. For sugar, salt and honey, missing or impossible figures are replaced with typical ones, because these foods barely vary. The result always says so. Before this rule, a salt whose data claimed 0 g of salt scored 80.

### Worked examples

Illustrative label values, not specific brands. Ratings are assumed for the example.

| Product | Points | Nutrition | Additives | Score | Band |
|---|---|---|---|---|---|
| Tinned chickpeas | −9 | 100 | 0 | **100** | Great |
| Still water | – | 100 | 0 | **100** | Great |
| Rolled oats | −5 | 97 | 0 | **97** | Great |
| Wholemeal bread, one rating 1 | −1 | 83 | −2 | **81** | Great |
| Extra virgin olive oil | 0 | 69 | 0 | **69** | Good |
| Plain whole yoghurt | 2 | 65 | 0 | **65** | Good |
| Orange juice, 100% | 4 | 55 | 0 | **55** | Good |
| Diet cola, two rating 1, one rating 2 | 4 | 55 | −12 | **43** | Limited |
| Cheddar | 16 | 30 | 0 | **30** | Limited |
| Butter | 19 | 23 | 0 | **23** | Poor |
| White sugar | 20 | 23 | 0 | **23** | Poor |
| Cooked ham, one rating 3, one rating 1 | 11 | 43 | −22 | **21** | Poor |
| Chocolate hazelnut spread, one rating 1 | 31 | 10 | −2 | **8** | Poor |
| Cola, one rating 1, one rating 2 | 12 | 17 | −10 | **7** | Poor |

Open questions: is 30 right for cheddar? Should portion size matter for foods eaten in small amounts, such as butter and spreads?

### Low, medium, high markers

These explain individual nutrients and do not feed the score. Starting point: UK front-of-pack guidance, per 100 g, to be verified and adapted to the launch country.

| | Low up to | High above | Drinks: low up to | Drinks: high above |
|---|---|---|---|---|
| Fat | 3 g | 17.5 g | 1.5 g | 8.75 g |
| Saturates | 1.5 g | 5 g | 0.75 g | 2.5 g |
| Sugars | 5 g | 22.5 g | 2.5 g | 11.25 g |
| Salt | 0.3 g | 1.5 g | 0.3 g | 0.75 g |

## Cosmetics

Concentrations are not on the label, so averaging would hide the one ingredient that matters. The **highest-rated ingredient** sets the starting value and the floor. Every other ingredient then deducts.

| Highest rating present | Start | Floor |
|---|---|---|
| 0 | 100 | 100 |
| 1 | 85 | 60 |
| 2 | 60 | 30 |
| 3 | 35 | 0 |

Each *additional* ingredient deducts 2 (rating 1), 6 (rating 2) or 10 (rating 3).

| Ratings above 0 | Score | Band |
|---|---|---|
| none | 100 | Great |
| 1 | 85 | Great |
| 1, 1, 1 | 81 | Great |
| 2, 1, 1 | 56 | Good |
| 2, 2, 2, 1, 1 | 44 | Limited |
| 3 | 35 | Limited |
| 3, 2, 2, 1 | 21 | Poor |
| 3, 3, 3, 2 | 9 | Poor |

Ratings consider five concerns separately, and the page names which applies: endocrine activity, allergy, irritation, cancer or reproductive hazard, environment. 

Rules:

- **No score** if the ingredient list is missing or if under 60% of its items are recognised. The number not assessed is always shown.
- **Fragrance ("parfum") and fragrance allergens** are rating 1, and the reason names the allergy.
- **Rinse-off and leave-on products are treated alike for now**, although it matters for some ingredients.
- **SPF products and medicated cosmetics** carry a note that the score does not assess whether they work. A low score must not discourage sun protection.

## Ratings

They live in `packages/core/src/additive-ratings.ts` and `cosmetics.ts`, each with a short reason.

- An additive without a rating of ours uses the European Food Safety Authority's (EFSA) finding on how many people exceed its guideline intake, as recorded by Open Food Facts: high gives 2, moderate gives 1, none gives 0. Otherwise it shows as "not rated" and deducts nothing.
- Reasons say who concluded what, never "toxic" or "dangerous".
- The International Agency for Research on Cancer (IARC) grades how strong the evidence is, not how large the risk is.
- European law is the reference for cosmetics because it is the most detailed. A product can be legal in Australia or India and still contain something Europe restricts.
