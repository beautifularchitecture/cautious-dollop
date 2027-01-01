# Kuya

A food and cosmetics scanner for Australia and India. People scan a barcode or search a name and see a score out of 100, the reasons, additives and allergens. It is live and open to anyone at https://kuya.fivehundredhours.workers.dev.

These are the instructions for every AI coding tool (Claude Code, GitHub Copilot, OpenCode).

## Map

| Where | What | Read first |
|---|---|---|
| `packages/core` | Scoring, barcodes, allergens, additives, label tables. Pure functions: no network, no storage | `.claude/rules/core.md`, `doc/scoring.md` |
| `apps/api` | Hono API on Cloudflare Workers, Neon PostgreSQL; PGlite on a computer | `.claude/rules/api.md`, `doc/design.md` |
| `apps/mobile` | Expo app: website now, Android and iPhone later | `.claude/rules/app.md`, `doc/screen-design.md` |
| `tools` | Starting locally, rating data, packing the website, checks | |
| `doc` | Intent, spec, design, scoring, testing, deploy, plan | `doc/README.md` |

Before changing files in one of the first three, read its rules file, even if your tool did not load it for you.

## Commands

Node.js 22 or newer.

| Command | Does |
|---|---|
| `npm ci` | Install |
| `npm test` | All tests. One file: `npx vitest run packages/core/test/core.test.ts` |
| `npm run typecheck` | Types in every package |
| `npm start` | Whole app at http://localhost:8787. Without the `data` folder the first start downloads about 1.6 GB, so ask first |
| `npm run build:web` | Build the website |
| `npm run check:browser -- <address>` | Click through the running app at phone size. Needs Playwright |
| `npm run sync:ai` | Copy the shared skills, agents and rules to where Copilot and OpenCode look |

## Never break these

1. **Never say "safe".** Say "no known risk" or "none listed in our data". Missing data is unknown, never good news.
2. **No data, no score.** Do not guess. The only typical figures allowed are in `packages/core/src/staples.ts`, and the result says when they were used.
3. A score is a whole number from 0 to 100, or absent. More sugar or salt, or another additive, never raises it. A high-concern additive caps it at 49.
4. **Allergens:** report one if either the source or our reading finds it. Keep "may contain" separate. When in doubt, warn.
5. Match additives by exact code or exact name, never by resemblance.
6. Allergen choices, history and favourites stay on the device. Barcode pictures never leave it. Label photos are sent to be read and must not be stored. Lookups are logged in Cloudflare with the IP address: log nothing more unless the owner asks, and never claim in the app that nothing is recorded.
7. Ratings are a draft that no expert has reviewed. Keep the app saying so, and never invent a source for one.
8. Do not copy Yuka's or Nutri-Score's text, names, logos or data.

## Secrets and the live service

- This repository is public. Never commit or print passwords, tokens, connection strings or personal details. `DATABASE_URL` lives only in Cloudflare and in your own shell.
- Never ask for a secret in chat. Tell the person where to enter it.
- **Ask before** deploying, writing to the live database, changing who can use Kuya, or spending money. Reading the live site is fine.
- Stay inside the free plans and within Open Food Facts' limit of 15 product reads a minute.

## Working here

- Make the smallest change that does the job. Match the code around it. Add a dependency only when there is no reasonable way without one, and say so.
- Fix causes, not symptoms. For a wrong result, look at the real product data first: see the `check-product` skill.
- Every behaviour change gets a test. Never weaken or skip a test to make it pass.
- Done means `npm test` and `npm run typecheck` pass and you looked at any changed screen. Say plainly what you did not check.
- Update the matching page in `doc` in the same change, including the test count in `doc/testing.md`.
- App wording: short, plain English (Australian spelling), no jargon.
- The owner is not a programmer. Explain results simply, and give exact steps for anything they must do.

## Git

- Work on a branch. Push to `main` or open a pull request only when the owner asks.
- Several tools work here. Pull before starting, and never force-push or discard changes you did not make.
- Commit subject: what changes for the user, in the imperative, such as "Score plain basics without an ingredient list".

## Skills and agents

Skills are in `.claude/skills`, agents in `.claude/agents`, area rules in `.claude/rules`. **Edit them only there**, then run `npm run sync:ai`. A test fails if the copies differ. See `doc/ai-tools.md`.
