---
applyTo: "apps/mobile/**"
---
<!-- Copy of .claude/rules/app.md. Edit that file, then run: npm run sync:ai -->

# App

- One codebase for the website, Android and iPhone. Guard browser-only code with `Platform.OS === 'web'`, and use React Native parts otherwise.
- Use the pieces in `ui.tsx` (`Page`, `Card`, `Button`, `Text`, `Line`) and the colours from `useTheme()`. No fixed colours, so dark appearance keeps working.
- Design for a phone first: 390 px wide, touch targets of at least 44 px, no sideways scrolling.
- Every control needs an accessible name. Never show meaning by colour alone: risk badges carry words too.
- Product text is shown as text, never as markup.
- Every screen needs its loading, empty, offline and error states.
- `api.ts` is the only place that calls the server. Add new calls to `demo.ts` as well.
- Anything filled in by reading a photo must be confirmed by the person before it is saved.
- Use versions that match the Expo release: `npx expo install <package>`, run in `apps/mobile`.
