---
name: change-scoring
description: Change how Kuya scores food or cosmetics, or add or change the risk rating of an additive or cosmetic ingredient. Use for formulas, points, bands, caps, deductions, ratings and plain basics.
---

# Change scoring

1. Read `doc/scoring.md` and `.claude/rules/core.md`.
2. State the change and its reason in one sentence. If it alters what scores mean, agree it with the owner first.
3. **A rating** needs a published finding from an authority (EFSA, FSANZ, FSSAI, IARC, WHO, SCCS) and its year. Write the reason in plain words without exaggerating: a hazard found at high doses is not proof of harm at normal ones. If you cannot open the source, do not add the rating.
4. Write the tests first: the worked example, plus products that must stay the same.
5. Make the change in `packages/core/src`:
   - formulas and bands: `scoring.ts`
   - additives: `additive-ratings.ts`; cosmetics: `cosmetics.ts`
   - plain sugar, salt, honey and the like: `staples.ts`
6. Update `doc/scoring.md`, and raise `METHOD_VERSION` if a formula changed.
7. Compare before and after on real products. Report how many changed, the biggest rises and falls, and anything surprising.
8. Follow the `check-work` skill.

People see new scores as soon as it is deployed. The stored copy, used for search order and better products, refreshes at the next import.
