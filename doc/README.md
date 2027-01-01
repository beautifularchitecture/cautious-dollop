# Documents

"Dollop" is a placeholder product name taken from the repository.

| Read in this order | What it settles |
|---|---|
| [intent.md](intent.md) | Why we are building this, for whom, and what we will not do |
| [spec.md](spec.md) | What the product does: requirements, edge cases, acceptance criteria |
| [scoring.md](scoring.md) | The food and cosmetic scoring formulas, with worked examples |
| [design.md](design.md) | Tech stack, architecture, main flows, decisions and alternatives |
| [data-sources.md](data-sources.md) | Where product data comes from, and what the licences require |
| [data-model.md](data-model.md) | Database schema and identifiers |
| [api.md](api.md) | HTTP contract used by all three clients |
| [screen-design.md](screen-design.md) | Screens, states, navigation, design tokens ([mockups](screens/mockups.png)) |
| [infrastructure.md](infrastructure.md) | AWS layout, Terraform modules, CI/CD, mobile releases, operations |
| [security-privacy.md](security-privacy.md) | Threats, health data, legal and app store obligations |
| [testing.md](testing.md) | What we test, how, and the release gates |
| [plan.md](plan.md) | Milestones, order, exit criteria, risks |

`scoring-reference.mjs` is the runnable reference for the formulas. It produced the examples in `scoring.md`:

```bash
node doc/scoring-reference.mjs
```

## Decisions needed from you

Each has a default, so work can start; the last column says when the default becomes expensive to change.

| # | Question | Default in these documents | Needed by |
|---|---|---|---|
| D1 | Which country do we launch in first? | Undecided. M0 measures barcode coverage in candidate countries | End of M0 |
| D2 | Is our scoring formula acceptable, or do you want it closer to Yuka's? | Our own, described in `scoring.md` | End of M1 |
| D3 | Who is the qualified nutrition and toxicology reviewer? | Nobody yet. Ratings stay marked "draft" and cannot go public | Engage in M1, sign-off before M7 |
| D4 | How does it make money? | Free, no adverts, no payment from brands. Premium considered after launch | M7 |
| D5 | Product name, domain and store accounts | "Dollop" as placeholder | M3 (store accounts), M7 (name) |
| D6 | Are we willing to publish our merged product database as open data? | Yes. Open Food Facts expects it | M0 |
