---
applyTo: "apps/api/**"
---
<!-- Copy of .claude/rules/api.md. Edit that file, then run: npm run sync:ai -->

# API

- `app.ts` has the routes and must run on both Cloudflare (`worker.ts`) and a computer (`local.ts`). Put anything specific to one of them in its own file.
- No Node-only modules in code the Worker uses. The free plan allows about 10 ms of processing per request and a 3 MB compressed Worker.
- All SQL goes through `db.query` with `$1` parameters. Never build SQL from user input.
- `schema.sql` must be safe to run again. Live tables are not changed by deploying: a schema change needs its own step, with the owner's agreement, before the code that uses it.
- Anything that costs money or calls others needs a limit for each visitor and for each day, as `/v1/labels` has.
- Products marked `edited` were added by people. Imports must never overwrite them, and visitors cannot change complete products.
- Errors are `{ code, title }`. The title is shown to people, so write it in plain words.
- Open Food Facts: at most 12 reads a minute, with a User-Agent. Never put a person's email in it unless they set `CONTACT`.
- Keep `wrangler.jsonc` and `wrangler.embedded.jsonc` in step.
- Tests use a real PostgreSQL in memory (PGlite) and a fake network. They need no account.
