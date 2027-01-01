# Product specification

Priority: **P1** = required for public launch, **P2** = soon after, **P3** = later.
Scoring rules are in [scoring.md](scoring.md); screens in [screen-design.md](screen-design.md).

## 1. Platforms

| | iPhone | Android | Web |
|---|---|---|---|
| Scan by camera | P1 | P1 | P1, where the browser allows camera access |
| Type a barcode | P1 | P1 | P1 |
| Search by name | P1 | P1 | P1 |
| Product result | P1 | P1 | P1, public and indexable by search engines |
| History, favourites | P1 | P1 | P1, in this browser |
| Allergen and diet profile | P1 | P1 | P1, in this browser |
| Offline reading of past scans | P1 | P1 | – |
| Account and sync | P1 | P1 | P1 |
| Add or correct a product | P1 | P1 | P2 |

English only at launch, with all text in translation files from the first screen. Ingredient names must match in every language present on packs in the launch country.

## 2. Scan

| ID | P | Requirement |
|---|---|---|
| SC-1 | P1 | Read EAN-13, EAN-8, UPC-A and UPC-E from the live camera |
| SC-2 | P1 | Validate the check digit before any network call; ignore invalid reads silently |
| SC-3 | P1 | Accept a code after two identical consecutive reads, then vibrate and show the result as a sheet over the camera |
| SC-4 | P1 | Torch button; manual barcode entry always visible |
| SC-5 | P1 | If camera permission is refused, search and manual entry still work, with a route to settings |
| SC-6 | P1 | Recognise shop-printed codes (prefixes 02 and 20–29), such as weighed deli items, and explain that they cannot be looked up |
| SC-7 | P1 | Offline: show the saved result if scanned before; otherwise queue it and look it up on reconnection |
| SC-8 | P2 | Compare two products side by side |
| SC-9 | P2 | QR codes containing a GS1 product link |

## 3. Search

| ID | P | Requirement |
|---|---|---|
| SE-1 | P1 | Search by product name, brand, or both, in any word order |
| SE-2 | P1 | Tolerate one typing error in words of five or more letters |
| SE-3 | P1 | Suggestions after two characters |
| SE-4 | P1 | Filter by food or cosmetic, category, score band, and "hide products listing my allergens" |
| SE-5 | P1 | Rank by text match first, then by popularity in the user's country. Score never silently affects rank |
| SE-6 | P1 | A barcode typed into search opens the product |
| SE-7 | P2 | Browse by category |

"Hide products listing my allergens" also hides products whose allergen data is missing, and states how many were hidden for each reason.

## 4. Product result

| ID | P | Requirement |
|---|---|---|
| PR-1 | P1 | Order of content: identity, allergen alert, score, reasons, nutrients, additives or ingredients, alternatives, sources |
| PR-2 | P1 | Score shown as number, word and shape; never colour alone |
| PR-3 | P1 | "Why this score" lists each contribution in points, and the formula version |
| PR-4 | P1 | Food: energy, fat, saturated fat, sugars, salt, fibre, protein per 100 g or ml, and per serving if known, with low, medium or high |
| PR-5 | P1 | Food: each additive with code, name, purpose, rating, one-sentence reason and links to sources |
| PR-6 | P1 | Food: processing level (NOVA 1–4) where known, as information that does not affect the score |
| PR-7 | P1 | Cosmetic: full INCI list in pack order, each with function, rating, reason and sources |
| PR-8 | P1 | Full original ingredient text as printed |
| PR-9 | P1 | Labels such as organic, vegan, palm-oil-free shown as facts that do not affect the score |
| PR-10 | P1 | Data source, date last updated, and "Report a problem" |
| PR-11 | P1 | Share link that opens the app if installed, otherwise the website |
| PR-12 | P1 | Up to five alternatives: same category, sold in the user's country, at least 15 points higher, no conflict with their profile. Never sponsored |

### Result states

| State | When | Shown |
|---|---|---|
| Scored | All required data present | Score and reasons |
| Nutrition only | Nutrients known, ingredients missing | Nutrients, "additives unknown", **no score** |
| Ingredients only | Ingredients known, nutrients missing | Additives and allergens, **no score** |
| Not rated | Excluded type (alcohol, infant formula, and so on) | Facts and the reason it is not rated |
| Not found | No source has it | Invitation to add it; scan is kept in history |
| Unavailable | Network or server failure | Retry. Must never be worded as "not found" |

## 5. Allergens and personal alerts

| ID | P | Requirement |
|---|---|---|
| AL-1 | P1 | User selects allergens from the launch country's legal list, plus EU list items not on it |
| AL-2 | P1 | Three distinct results: **Listed** in ingredients, **May contain**, and **Not listed in our data – check the pack** |
| AL-3 | P1 | The third result is never green and never uses the words "safe", "free from" or a tick |
| AL-4 | P1 | If ingredients are missing: "We have no ingredient data. Check the pack" |
| AL-5 | P1 | Matching happens on the device. The server never receives the profile unless sync is on |
| AL-6 | P1 | Cosmetics: fragrance allergens regulated in the EU can be selected individually |
| AL-7 | P1 | Diet preferences: vegetarian, vegan, palm-oil-free, avoid chosen additives |
| AL-8 | P1 | Personal alerts never change the score |
| AL-9 | P2 | Several profiles, for example one per child |

Allergen lists by region, to be verified against current law when D1 is settled:

- **EU and UK (14):** cereals containing gluten, crustaceans, eggs, fish, peanuts, soybeans, milk, nuts, celery, mustard, sesame, sulphites, lupin, molluscs.
- **US (9):** milk, eggs, fish, crustacean shellfish, tree nuts, peanuts, wheat, soybeans, sesame.
- **Australia and New Zealand:** wheat and gluten cereals, fish, crustacea, molluscs, egg, milk, lupin, peanut, soy, sesame, individual tree nuts, sulphites.

Nuts and gluten cereals are stored individually (almond, hazelnut, wheat, barley) because people are often allergic to one and not the rest.

## 6. History, favourites, account

| ID | P | Requirement |
|---|---|---|
| AC-1 | P1 | History and favourites work without an account, stored on the device |
| AC-2 | P1 | Delete one item or everything |
| AC-3 | P1 | Optional account: Apple, Google, or email code |
| AC-4 | P1 | Sync of history and favourites; profile sync is a separate, explicit consent, off by default |
| AC-5 | P1 | Delete account inside the app and on the web; export own data as JSON |
| AC-6 | P2 | Insights: share of scans by score band over time |

## 7. Add or correct a product

| ID | P | Requirement |
|---|---|---|
| CO-1 | P1 | After "not found", choose food or cosmetic and photograph front, ingredients, and nutrition table (food) |
| CO-2 | P1 | Text is read from the photos and shown to the contributor to correct before sending |
| CO-3 | P1 | Implausible values rejected: sugars above carbohydrates, saturates above fat, any component above 100 g per 100 g, energy inconsistent with nutrients by more than 20% |
| CO-4 | P1 | New entries show "Added by the community, not yet checked" until reviewed |
| CO-5 | P1 | Contributor agrees that data and photos are released under the open licences |
| CO-6 | P1 | Accepted entries are sent to Open Food Facts or Open Beauty Facts |
| CO-7 | P1 | Changes to allergens or ingredients on a popular product always need human review |

## 8. Administration

P1, internal website, staff accounts with two-factor sign-in.

- Review queue for contributions and problem reports
- Edit additive and ingredient ratings with sources; two-person approval to publish
- Preview how a rules change moves scores, before publishing: how many products change band, and which popular ones
- Correct or hide a product; every action logged
- Process for brands disputing a rating: evidence reviewed, outcome recorded, never expedited for payment

## 9. Quality requirements

| Area | Requirement |
|---|---|
| Speed | Product lookup by API: 95th percentile under 150 ms cached, 400 ms uncached. Search under 300 ms. App cold start under 2 s on a mid-range Android phone |
| Availability | 99.5% monthly at launch. Scanned history readable during an outage |
| Scale | 50 lookups per second at launch without redesign; 500 by adding capacity |
| Accessibility | WCAG 2.2 AA; VoiceOver and TalkBack; text at 200%; scan result announced aloud |
| Devices | Minimum versions follow the chosen Expo SDK; web: current and previous major browsers |
| Reproducibility | Any score can be recalculated from stored inputs and its formula version |
| Privacy | No advertising identifiers or third-party trackers; no search terms or barcodes tied to identity in analytics |

## 10. Acceptance scenarios for launch

1. A new user installs, opens, scans a known product and sees a score with no sign-up.
2. With "milk" selected, scanning milk chocolate shows "Listed: milk" above the score, within the first screen.
3. With "milk" selected, a product with no ingredient data shows "check the pack", not reassurance.
4. In flight mode, a product scanned yesterday opens fully.
5. Searching "choclate hazelnut" finds chocolate hazelnut spreads.
6. An unknown barcode leads to contribution, and the submission appears in the review queue.
7. A shared product link opens the app where installed and the web page elsewhere.
8. Deleting an account removes its server data within 30 days, and sign-in no longer works.
9. A published rules change gives the same score for the same product on all three platforms.
