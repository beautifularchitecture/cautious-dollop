# Security, privacy and compliance

Items marked **LEGAL** need professional advice for the launch country.

## What could go wrong

| Risk | Effect | Response |
|---|---|---|
| We show no allergen when there is one | **Physical harm** | Three-way result, missing data stated, union of two readings, no fuzzy matching, "check the pack" always shown, staff can hide a product at once |
| Malicious edit removes an allergen | Physical harm | Human review of any allergen or ingredient change on popular products; removals never applied automatically |
| Health profile leaks | Serious privacy harm | On the device by default; encrypted when synced; excluded from logs and analytics |
| Brand disputes a rating | Legal cost | Sourced wording, recorded review, dispute process |
| Data scraping | Cost, slowness | Rate limits, firewall, open export as the legitimate route |
| Spam submissions | Bad data | App attestation, daily limits, review |
| Malicious upload | Compromise | Signed addresses, size and type limits, images re-encoded, never served in original form |
| Staff account taken over | Scores altered | Two-factor, two-person publishing, append-only log |
| Dependency compromise | Everything | Lockfile, automated scanning, delayed adoption of new releases |

## Controls

- TLS everywhere; encryption at rest for database, buckets and backups
- Sign-in tokens validated on every request; every `/me` query limited by the signed-in user, with tests that attempt to cross accounts
- Minimum permissions per service: the web service has no database access
- Validation at the edge of the API; parameterised queries only
- Ingredient text and names are untrusted: escaped on every display, including admin
- Photo text read by a model is data, never instructions; its output must fit a strict schema
- Independent security test before launch

## Privacy

Allergies and some diets can reveal health or belief, which the GDPR and similar laws treat as special category data.

1. Default: the profile never leaves the device.
2. Sync needs separate, explicit consent, recorded with the wording shown. Withdrawing it erases the server copy.
3. Consent is never bundled with the terms.
4. No advertising or sale of data. Analytics are counts of events without identity.
5. Not directed at children. A parent stores a child's allergies on the parent's own device. **LEGAL:** age rules.
6. A data protection impact assessment is done before sync is released.
7. Each processor (AWS, crash reporting, photo reading) is listed publicly with a signed agreement.

## App stores

From Apple's guidelines, read in January 2027. Recheck before submission; the equivalent Google policies still need reading.

| Rule | What we do |
|---|---|
| 1.4.1: health apps may be reviewed more strictly, should state data and method, and remind users to see a doctor | Method and sources inside the app; advice reminder in onboarding and on method page |
| 4.8: an app with third-party sign-in must offer a privacy-preserving equivalent | Sign in with Apple beside Google |
| 5.1.1(v): account deletion in the app; no needless personal data | Delete in settings; no account needed for core use |
| 5.1.3: limits on health data; none in iCloud | Profile excluded from device cloud backup |

Excluding the profile from backup means a new phone starts empty unless sync is on. The profile screen must say so.

## Law and licences

| Topic | Action |
|---|---|
| ODbL and CC BY-SA | Attribution everywhere, open export live at launch. **LEGAL** on ratings and scores |
| Nutri-Score trademark | Do not use the name, letters or logo as our score. **LEGAL** before mentioning it in marketing |
| Yuka | No copying of ratings, text, design or brand. Name it only in factual comparison |
| Medical device rules | Information only; no diagnosis, no "safe for you". **LEGAL** confirmation |
| Health and nutrition claims | Applies to marketing text too |
| Comparative statements about brands | Sourced, factual, dated. **LEGAL** review of templates and the top 50 ratings |
| Accessibility law | WCAG 2.2 AA |

## Wording shown to users

> This score is general information, not medical advice. Product recipes change. If you have an allergy, always check the label on the pack.

Short form beside every allergen result: **Always check the pack.**

## If allergen data is wrong

1. Hide the product or correct it, and clear the cache. Target: within 1 hour of confirmation, every day.
2. Find other products affected by the same cause.
3. Notify users who have it in synced history. Devices check their saved products against a corrections list at next opening.
4. Record the cause and add a test.
