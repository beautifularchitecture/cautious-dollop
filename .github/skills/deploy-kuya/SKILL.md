---
name: deploy-kuya
description: Put the current version of Kuya online at Cloudflare. Only when the owner clearly asks to deploy, publish or put it live.
disable-model-invocation: true
---

# Deploy

This changes the public site for everyone. Continue only if the owner asked for it in this conversation.

1. Follow the `check-work` skill. Do not deploy failing tests or uncommitted work.
2. If `apps/api/schema.sql` changed, the live database needs that change first. Show the owner the exact SQL and get a yes.
3. Check the sign-in with `npx wrangler whoami`, run in `apps/api`. If it is not signed in, the owner runs `npx wrangler login` there. Never ask for a token in chat.
4. Build and deploy, from the repository root:

   ```bash
   npm run build:web
   ```

   ```bash
   cd apps/api && npx wrangler deploy
   ```

   If uploading the files fails with 401 (this happens in Claude Code's cloud sessions), use this instead:

   ```bash
   npm run embed && cd apps/api && npx wrangler deploy -c wrangler.embedded.jsonc
   ```

5. Wait about 20 seconds, then check the live site:

   ```bash
   npm run check:browser -- https://kuya.fivehundredhours.workers.dev
   ```

6. If it is broken, run `npx wrangler rollback` in `apps/api`, then find the cause.
7. Report the address, what changed and what you checked. Remind people to close and reopen Kuya on their phones.

The secret `DATABASE_URL` is already saved in Cloudflare. Deploying does not change it.
