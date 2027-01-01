---
name: check-work
description: Check a change before calling it finished. Use after editing code and before committing, and when asked to test or verify Kuya.
---

# Check your work

1. Run `npm test` and `npm run typecheck`. They are independent, so run them at the same time.
2. Read your own diff. Look for secrets, leftovers, and anything the request did not ask for.
3. Check it against "Never break these" in `AGENTS.md`.
4. If a screen or the API changed, follow the `run-kuya` skill and use the changed part yourself. Try an empty, a wrong and an offline case, and dark appearance.
5. If a name or data rule changed, try it on real products: some that must match, and some that look alike but must not.
6. Update the matching page in `doc`, and the test count in `doc/testing.md`.
7. Report what you ran and its result. If a test fails, show it. If you could not check something, such as a real iPhone, say so.

Never skip, loosen or delete a test to get a pass. If a test is wrong, explain why before changing it.
