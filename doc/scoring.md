# Scoring

**Status: draft for expert review.** The formula structure is an engineering proposal. Additive and ingredient ratings must be approved by a qualified reviewer (D3) before any public release.

Scoring is a pure function: same inputs and same `rules_version`, same output. It runs on the server, and only there, so all clients agree.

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

These values were read from the Open Food Facts implementation. **Before coding, check them against the official Santé publique France document.** That implementation is AGPL-licensed: write ours from the specification, do not copy code.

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
| 1 | Limited: minor or uncertain evidence, or affects sensitive people | 2 |
| 2 | Moderate: an authority notes likely intake above its guideline, or credible evidence of harm | 8 |
| 3 | High: recognised hazard, or withdrawn by a major authority | 20, and score cannot exceed 49 |

Total deduction is at most 40. Score is never below 0. An unrated additive is shown as "not yet rated", deducts nothing, and enters the review queue.

Doses are not printed on packs, so a rating reflects *presence*. Every additive page must say so.

### Required data

Energy, sugars, saturated fat, salt (and total fat for the fats group), a category, and an ingredient list. If any is missing, there is no score. Two exceptions:

- missing **fibre** counts as 0 and is disclosed;
- **fruit and vegetable %** may be estimated from ingredient order, and is marked "estimated".

Water, and products with a single known ingredient, do not need an ingredient list.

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

Questions for the reviewer: is 30 right for cheddar? Should portion size matter for foods eaten in small amounts, such as butter and spreads?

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

Ratings consider five concerns separately, and the page names which applies: endocrine activity, allergy, irritation, cancer or reproductive hazard, environment. A rating can depend on use: an ingredient in a rinse-off shampoo may rate lower than in a leave-on cream.

Rules:

- **No score** if the ingredient list is missing or if under 90% of its items are recognised.
- **Fragrance ("parfum") and fragrance allergens** are rating 1, with a personal alert for people who select them.
- **A match on a prohibited-substances list** goes to human review before display. Name matching makes mistakes, law differs by country, and trace exceptions exist.
- **SPF products and medicated cosmetics** carry a note that the score does not assess whether they work. A low score must not discourage sun protection.

## Rating an ingredient

Each rating record holds: rating per concern, conditions (leave-on, rinse-off, food category), a one-sentence plain reason, at least one source, author, reviewer and review date.

Evidence order: opinions of public authorities (EFSA, SCCS, JECFA, FDA, IARC), then systematic reviews, then individual human studies, then animal or cell studies. The last alone cannot justify rating 3.

IARC classes describe *strength of evidence* that something can cause cancer, not how large the risk is. Our text must keep that distinction.

Wording rule: state who concluded what. "EFSA concluded in [year] that…", never "toxic" or "dangerous". Yuka was sued by French meat producers over its nitrite statements, lost at first instance and won on appeal. Careful sourcing is our defence too.

## Changing the rules

- `rules_version` uses semantic versioning. Ratings and formula are released together as an immutable bundle.
- Publishing needs an impact report and two approvals.
- All products are rescored in the background; the old version stays live until the new one is complete, then switches at once.
- A public changelog explains each change.
