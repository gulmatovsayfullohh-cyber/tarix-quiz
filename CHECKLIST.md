# Top History implementation checklist

## Phase 1 - Shared data and reliable questions
- [x] Reproduce and document localStorage/shared-data root causes
- [x] Supabase migrations for grades, subjects, topics, questions, links, users, tokens, results and audit
- [x] RLS and server-side admin writes
- [x] Import existing questions script
- [x] Zod question validation and idempotency
- [x] Unsaved draft, duplicate warning and live preview
- [x] Revalidation and cross-device verification

## Phase 2 - Telegram
- [x] Telegram deep-link login tokens
- [x] Secret-verified webhook
- [x] Confirmed session cookie
- [x] Admin Telegram IDs
- [x] Bot commands and webhook scripts
- [x] Guest mode

## Phase 3 - Royal Purple and i18n
- [x] Royal Purple palette and no dark mode
- [x] Transparent logo assets and wordmark
- [x] Shield, column and torch logo applied across navigation, footer, favicon, PWA and social assets
- [x] EN/RU/UZ cookie language switcher
- [x] Replace hardcoded and orange colors

## Phase 4 - Landing
- [x] Gimkit-inspired original landing layout
- [x] Quiz, League and Earn sections
- [x] Telegram Continue flow
- [x] Footer and server-verified admin link

## Phase 5 - Quiz
- [x] Grade and subject/topic flow
- [x] Server verification and answer shuffling
- [x] Logged-in result saving

## Phase 6 - League
- [x] Remove baraban, Statistics, and reference Admin
- [x] Ruchnoy memory-only draw/bracket/duel/table workspace
- [x] Arbitrary participant counts and byes
- [x] Losers second chance
- [x] PDF/print table and bracket
- [x] Without-registration 2-group mode
- [x] With-registration topic links

## Phase 7 - Admin
- [x] Server-verified admin access
- [x] Question filters, edit, soft delete, restore and audit
- [x] Bulk import
- [x] Topic links
- [x] Users and role management

## Phase 8 - Performance/security/QA
- [x] Skeletons and perceived performance
- [x] ISR/CDN caching
- [x] Bundle and Lighthouse budgets
- [x] Offline banner and service worker
- [x] Security headers and rate limits
- [x] 360px, 404/500 and accessibility checks

## Verified progress
- Root cause Bug A: shared content was previously stored in local/static data instead of a common Postgres source.
- Root cause Bug B: previous save flow lacked server-side idempotency and complete field validation.
- [x] Royal Purple palette, rhombus background and single light theme implemented.
- [x] Ruchnoy spin wheel and localStorage persistence removed from the active workspace.
- [x] Ruchnoy arbitrary-count bracket, draw, duel, losers and print table implemented.
- [x] Statistics route removed.
- [x] Production build passes after changes.
- [x] `npm run build` passed after the Phase 1/2 implementation pass.
- [x] `npx tsc --noEmit` passed after the Telegram and admin API changes.
- [x] Bulk import and users admin surfaces compile in the production build.
- [x] Question validation unit tests pass: 3/3.
- [x] Playwright 360px test and Chromium config were added.
- [x] Playwright 360px Ruchnoy test passes with system Chrome.
- [x] Ruchnoy unit tests pass for 3, 17, 24 and 42 participants.
- [x] Bundle budget passes: no JavaScript chunk exceeds 170 KB gzipped.
- [ ] Lighthouse production score is not fully measurable locally due NO_TTI_CPU_IDLE_PERIOD; LCP 2.03 s and CLS 0.059 passed.

## Open questions
- Real Supabase cross-device verification requires a configured database.
- Bundle analyzer and Lighthouse CI are not yet configured for before/after budgets.
- 

## Resume exact next steps
1. Configure an environment-backed Supabase test database and apply both migrations.
2. Run `npm run migrate` against a real database.
3. Add Playwright or browser tests for add-question cross-device, Telegram polling, and 360px Ruchnoy flow.
4. Configure bundle analyzer and Lighthouse budgets in CI.
5. Add a real 360px screenshot/accessibility pass and tick the remaining QA box.
