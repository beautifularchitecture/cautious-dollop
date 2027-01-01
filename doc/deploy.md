# Putting Kuya online

Kuya went online on 1 January 2027, on the free plans of Cloudflare and Neon (Sydney). To update it after a code change, repeat steps 3 and 4. Secrets stay in place.

## You need

- A Cloudflare account (free plan)
- A Neon account (free plan)
- An invite code for each person: at least 8 characters, hard to guess

## Steps

1. In Neon, create a project in the region closest to you (Sydney or Singapore) and copy its connection string.
2. Load the products into Neon. Run this again every month or so to refresh them.

   ```bash
   DATABASE_URL='paste-the-connection-string' npm run import --workspace @kuya/api
   ```

3. Build the website.

   ```bash
   npm run build:web
   ```

4. Sign in to Cloudflare and deploy.

   ```bash
   cd apps/api && npx wrangler login && npx wrangler deploy
   ```

   If uploading the website files fails with "401 Unauthorized" (this happens where a proxy supplies the Cloudflare token), pack the website into the app instead. This is how it was first put online:

   ```bash
   npm run embed && cd apps/api && npx wrangler deploy -c wrangler.embedded.jsonc
   ```

5. Save the two secrets. Separate several invite codes with commas.

   ```bash
   npx wrangler secret put DATABASE_URL
   ```

   ```bash
   npx wrangler secret put INVITE_CODES
   ```

Wrangler prints the address, such as `https://kuya.<your-name>.workers.dev`. Until both secrets are saved, the site opens but every request is refused or fails.

The database password can also be changed in Neon. Afterwards save `DATABASE_URL` again, in Cloudflare under the app's Settings, Variables and Secrets.

To remove someone, save `INVITE_CODES` again without their code.

## On a phone

**Website (free).** Open the address in Chrome or Safari, enter the code, and allow the camera. On iPhone use Share, then Add to Home Screen.

**Android app.** An APK can be built from the same code with EAS Build. Set `EXPO_PUBLIC_API_URL` to the address above first. Google is extending developer verification for apps installed outside the Play Store during 2027; its free limited account covers up to 20 devices. Check the current rule.

**iPhone app.** Needs the Apple Developer Program (paid, yearly) and TestFlight. Each build lasts 90 days.

## Limits to know

| Service | Free allowance | What happens beyond it |
|---|---|---|
| Cloudflare Workers | 100,000 requests a day, 10 ms of processing each | Requests fail until the next day |
| Neon | 1 GB, 100 compute hours a month | The full import uses 133 MB |
| Neon when idle | Sleeps after 5 minutes | The first request afterwards is slower |
| Open Food Facts | 15 product reads a minute | Kuya stops at 12 and says "still looking" |
