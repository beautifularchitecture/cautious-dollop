# Plan

| Milestone | Contents | State |
|---|---|---|
| M0 Data | Measure real coverage for Australia and India | Done |
| M1 Core | Scoring, barcodes, ingredient and allergen reading, draft ratings, import | Done |
| M2 API | Lookup, search with suggestions, alternatives, adding products, invite codes | Done, runs locally |
| M3 Web | Scan, search, product, history, favourites, allergens, add product | Done, **waiting for the owner's test** |
| M4 Online | Neon and Cloudflare, real phones in real shops | Waits for the owner's go-ahead |
| M5 Android | APK from the same code | Later |
| M6 iPhone app | TestFlight, if the website is not enough | Later, needs a paid Apple account |
| M7 Easier adding | Read the label from photos instead of typing | Later |

## Before M4

- The owner tries the preview and lists changes
- Cloudflare and Neon accounts
- Invite codes

## First things to check once online

- Scanning on several real phones, including an older one
- Live lookups at Open Food Facts, which could not be reached from the build environment
- Processing time on Cloudflare's free plan (limit: 10 ms a request)
- Fifty products from real kitchens in both countries: how many are found, and are the details right?

## Known gaps

- Most Australian entries have nutrition but no ingredient list, so they show "nutrition only". Anyone in the group can add the ingredients.
- Ratings are a draft and no expert has reviewed them.
- Ingredient lists are read well in English only.
- Products we add are not sent back to Open Food Facts yet. They would welcome it.

## If it ever goes public

Expert review of ratings, legal advice (data licence, brand statements, medical wording), proper accounts and deletion, an open data export, moderation, and app store review.
