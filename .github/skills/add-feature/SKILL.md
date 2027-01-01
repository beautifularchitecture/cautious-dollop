---
name: add-feature
description: Plan and build a new Kuya feature from the request to a checked change, with its documents. Use for anything new that people will see or use.
---

# Add a feature

1. Read `doc/intent.md` and `doc/spec.md`. If the request goes against the principles or "Not in scope", say so before building.
2. Say how you understand the request in one or two sentences. Ask only if a wrong guess would waste real work.
3. Find what exists already. Reuse `ui.tsx`, `api.ts` and `packages/core`.
4. Build in this order, with tests as you go: logic in `packages/core`, route in `apps/api`, call in `api.ts` and `demo.ts`, then the screen.
5. Ask of every feature:
   - What does it show with no data, no network, or wrong input?
   - Does anything new leave the device? If so, say it on the screen and in `doc/design.md`.
   - Could a stranger use it to cost money or spoil data? Add limits.
   - Does it work with one hand on a small phone, and with a screen reader?
6. Update `doc/spec.md`, and `doc/design.md` or `doc/screen-design.md` if they changed.
7. Follow the `check-work` skill. Offer to deploy; do not deploy by yourself.
