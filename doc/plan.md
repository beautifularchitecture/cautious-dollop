# Implementation plan

Nine milestones. Each ends with something demonstrable and a decision to continue. Sizes are relative effort: S, M, L. There are no dates because launch depends more on outside parties (reviewer, lawyer, store verification) than on coding.

```mermaid
flowchart LR
  M0[M0 Prove the data<br/>and foundations] --> M1[M1 Scoring<br/>and import]
  M1 --> M2[M2 API<br/>and search]
  M2 --> M3[M3 Mobile app<br/>food]
  M2 --> M4[M4 Website]
  M1 --> M5[M5 Cosmetics]
  M3 --> M5
  M3 --> M6[M6 Accounts,<br/>contributions, admin]
  M4 --> M6
  M5 --> M7[M7 Beta<br/>and launch]
  M6 --> M7
  M7 --> M8[M8 After launch]
```

M3 and M4 can run in parallel. M3 comes first if they cannot, because scanning in a shop is the product.

## M0: Prove the data and lay foundations (M)

The question: **is there enough open data to be useful in our launch country?**

- Coverage study in candidate countries ([method](data-sources.md#measuring-coverage-m0))
- Scan trial: a minimal Expo app on two real phones reading real packs
- Repository, checks, staging infrastructure, one endpoint deployed
- Start slow external tasks: store accounts, domain, expert reviewer, first legal consultation, message to Open Food Facts

**Done when:** coverage report written; D1 and D6 decided; a phone scans a code and shows a name from the staging API.
**Stop or change course if:** food coverage is below 60%. Then choose another country, budget for commercial data, or lead with contributions.

## M1: Scoring engine and import (L)

- `barcode`, `scoring`, ingredient reading, allergen reading, each with reference sets
- Nutrition table verified against the official document
- Database schema, full import, daily changes, safety checks
- First 150 additives rated in draft, ordered by how often they appear

**Done when:** the whole export imports unattended; reference sets pass; the reviewer has seen the score distribution and 100 familiar products; D2 decided.

## M2: API and search (M)

- Lookup with live fallback and limiter, search, suggestions, substances, alternatives
- Generated client; caching; rate limits; dashboards and alarms

**Done when:** speed and load targets met on staging; search reference set passes.

## M3: Mobile app, food (L)

- Scan, result, explanation, search, history, favourites, offline
- Allergen and diet profile with on-device matching
- All states, dark mode, screen readers
- Internal releases for iPhone and Android

**Done when:** acceptance scenarios 1 to 5 pass on real phones; ten people use it on a real shopping trip and we have acted on what they report.

## M4: Website (M)

- Search, product and ingredient pages, method page, camera scanning, browser history and profile
- Sitemap, structured data, links that open the app

**Done when:** scenarios 1, 2, 3, 5 and 7 pass in the browser; no accessibility violations.

## M5: Cosmetics (L)

- Open Beauty Facts import, INCI reading, cosmetic formula
- First 300 cosmetic ingredients rated in draft; fragrance allergens
- Result screen variations on app and web

**Done when:** cosmetic reference sets pass, and coverage decides between full and "beta" release.

## M6: Accounts, contributions, administration (L)

- Sign-in with Apple, Google and email; sync; consent; export; deletion
- Photo contributions, text reading trial, plausibility checks, upstream sending
- Admin: review queue, rating editor, impact report, hide product, audit log

**Done when:** scenarios 6 and 8 pass; a product goes from unknown to public in one pass; privacy assessment complete.

## M7: Beta and launch (M)

- Production environment; restore rehearsal; load and security tests
- Closed beta of 100 to 300 people for at least two weeks of real use
- Expert sign-off of ratings; legal review of wording, licences and top 50 ratings
- Store listings, privacy declarations, support address, method page, open export live

**Launch checklist**

- [ ] All release gates in [testing.md](testing.md)
- [ ] No rating in "draft" is public
- [ ] Every LEGAL item answered in writing
- [ ] Measures in [intent.md](intent.md) met, or a recorded decision to proceed
- [ ] Allergen incident rehearsed
- [ ] OFF informed and limits agreed
- [ ] D3, D4 and D5 settled

**Done when:** staged release reaches 100% with no alarm outstanding.

## M8: After launch

Ordered by what use shows: comparison, several profiles, more countries and languages, insights, premium, category browsing, home-screen widget, environmental information.

## Who does what

| Work | Who |
|---|---|
| Code, tests, infrastructure, documents | Claude Code, reviewed by you |
| Decisions D1 to D6, accounts, payments, store submissions | You |
| Collecting barcodes in shops, trying phones | You and helpers |
| Approval of ratings and formula | Qualified nutritionist and toxicologist |
| Items marked LEGAL | Lawyer |

Draft ratings prepared by AI are research notes with links, for an expert to accept or reject. They are never published unreviewed.

## Main risks

| Risk | Likelihood | Effect | Answer |
|---|---|---|---|
| Too few products found | High for cosmetics, medium for food | People leave | M0 gate, contributions, paid data |
| Wrong allergen information | Medium | Harm | Controls in [security-privacy.md](security-privacy.md) |
| No expert reviewer | Medium | Cannot launch | Begin search in M0 |
| Share-alike reaches our ratings | Medium | Less exclusivity | Separate schemas, early advice; the product still works if open |
| Brand complaint | Medium | Cost, distraction | Sources, careful wording, process |
| Store rejection | Medium | Delay | Method and sources in the app, early TestFlight |
| Scanning fails on cheap phones | Low to medium | Poor first impression | M0 trial, replaceable scanner |
| Open Food Facts changes terms or limits | Low | Stale data | Own copy, relationship, several sources |

## First tasks

1. You: shortlist two or three candidate launch countries.
2. Claude: coverage script that takes a list of barcodes and produces the report.
3. You: collect barcodes, by photographing shelves and packs.
4. Claude: repository skeleton, checks and the scan trial app.
5. You: open the Apple, Google and AWS accounts.
