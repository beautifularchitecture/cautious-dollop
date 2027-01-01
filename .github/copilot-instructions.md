# Kuya

Follow `AGENTS.md` in the repository root. It is the full set of instructions, shared by every AI tool used here. If it is not already in your context, read it before answering or changing anything.

The rules that matter most, also when reviewing code:

- Never call a product or ingredient "safe". Missing data is unknown, never good news, and gives no score.
- Report an allergen if either the source or our own reading finds it.
- Health choices and barcode pictures never leave the device. Label photos are never stored.
- This repository is public: no secrets or personal details.
- Every behaviour change has a test. `npm test` and `npm run typecheck` must pass.
- Ask before deploying or writing to the live database.
