---
name: run-kuya
description: Start Kuya on this computer and look at it. Use to run, preview, try or take a screenshot of the app, or to see a change working.
---

# Run Kuya

1. Run `npm ci` if `node_modules` is missing.
2. Check for product data: `data/food.csv.gz` with `data/beauty.csv.gz`, or `apps/api/.data/loaded`. If there is none, the first start downloads about 1.6 GB. **Ask before starting that.** Without data you can still run `npm test`, or look at a read-only part of the live site.
3. Start `npm start` in the background. Wait until http://localhost:8787 answers; the first start also builds the website.
4. Run `npm run check:browser -- http://localhost:8787`, or open it at phone size (390 × 844).
5. Stop the server you started. Do not stop programs you did not start.

On a phone: `npm run start:wifi` prints an https address and a code. The phone warns about the certificate once. The live camera works only over https.

After a change to the app or `packages/core`, stop and run `npm start` again: it rebuilds the website by itself.
