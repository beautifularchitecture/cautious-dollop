---
name: refresh-products
description: Reload product data from Open Food Facts and Open Beauty Facts into the live database. Only when the owner clearly asks to refresh or import products.
disable-model-invocation: true
---

# Refresh the products

This writes to the live database. Continue only if the owner asked for it.

1. It downloads about 1.6 GB and can take a long time. The free Neon plan holds 1 GB; the full set used 133 MB in January 2027.
2. The owner puts the connection string in their own terminal as `DATABASE_URL`. Never ask for it in chat, print it, or write it to a file in the repository.
3. Try it on the local database first, which is used when `DATABASE_URL` is not set.
4. Run it:

   ```bash
   npm run import --workspace @kuya/api
   ```

5. Products people added are kept (`edited`). Stored scores are refreshed with the current rules.
6. Afterwards, check a few searches on the live site and report how many foods and cosmetics there are.
