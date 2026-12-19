# Top History implementation checklist

## Phase 1 - Shared data and reliable questions
- [ ] Reproduce and document localStorage/shared-data root causes
- [ ] Supabase migrations for grades, subjects, topics, questions, links, users, tokens, results and audit
- [ ] RLS and server-side admin writes
- [ ] Import existing questions script
- [ ] Zod question validation and idempotency
- [ ] Unsaved draft, duplicate warning and live preview
- [ ] Revalidation and cross-device verification

## Phase 2 - Telegram
- [ ] Telegram deep-link login tokens
- [ ] Secret-verified webhook
- [ ] Confirmed session cookie
- [ ] Admin Telegram IDs
- [ ] Bot commands and webhook scripts
- [ ] Guest mode

## Phase 3 - Royal Purple and i18n
- [ ] Royal Purple palette and no dark mode
- [ ] Transparent logo assets and wordmark
- [ ] EN/RU/UZ cookie language switcher
- [ ] Replace hardcoded and orange colors

## Phase 4 - Landing
- [ ] Gimkit-inspired original landing layout
- [ ] Quiz, League and Earn sections
- [ ] Telegram Continue flow
- [ ] Footer and server-verified admin link

## Phase 5 - Quiz
- [ ] Grade and subject/topic flow
- [ ] Server verification and answer shuffling
- [ ] Logged-in result saving

## Phase 6 - League
- [ ] Remove baraban, Statistics, and reference Admin
- [ ] Ruchnoy memory-only draw/bracket/duel/table workspace
- [ ] Arbitrary participant counts and byes
- [ ] Losers second chance
- [ ] PDF/print table and bracket
- [ ] Without-registration 2-group mode
- [ ] With-registration topic links

## Phase 7 - Admin
- [ ] Server-verified admin access
- [ ] Question filters, edit, soft delete, restore and audit
- [ ] Bulk import
- [ ] Topic links
- [ ] Users and role management

## Phase 8 - Performance/security/QA
- [ ] Skeletons and perceived performance
- [ ] ISR/CDN caching
- [ ] Bundle and Lighthouse budgets
- [ ] Offline banner and service worker
- [ ] Security headers and rate limits
- [ ] 360px, 404/500 and accessibility checks

## Verified progress
- [x] Royal Purple palette, rhombus background and single light theme implemented.
- [x] Ruchnoy spin wheel and localStorage persistence removed from the active workspace.
- [x] Ruchnoy arbitrary-count bracket, draw, duel, losers and print table implemented.
- [x] Statistics route removed.
- [x] Production build passes after changes.

## Open questions
- Lighthouse, browser automation and real Supabase cross-device verification are not available in the shared shell yet.
