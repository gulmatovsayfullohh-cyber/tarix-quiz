# Top History Slim-Down and Speed Checklist

Status rule: unchecked until direct proof exists.

## Open questions
- Baseline Lighthouse used local dev server `127.0.0.1:3000` after route capture: `/` 82, `/grades/8` 72, `/quiz` 39, `/league` 71.
- Baseline full lint was already red with 9 errors and 12 warnings; it remains a gate for later phases.
- Auth, locale, and database gates depend on production configuration and external Telegram availability.

## Phase 0: Baseline
- [x] Tag `pre-cleanup` and create branch `cleanup/slim`. Proof: tag and branch verified locally.
- [x] Record `next build` route table. Proof: 27 app routes; static/dynamic table in baseline report.
- [x] Record First Load JS per route. Proof: `.next/build-manifest.json` plus `npm run check:performance` reports `/`, `/grades/8`, `/quiz`, `/league` at 128.4 KB gz each.
- [x] Save bundle analyzer client/edge/nodejs reports. Proof: `.next/analyze/*.html`.
- [x] Record Lighthouse mobile for `/`, `/grades/8`, `/quiz`, `/league`. Proof: `/` 82, `/grades/8` 72, `/quiz` 39, `/league` 71.
- [x] Record dependency count and tracked source line/file counts. Proof: 23 direct dependencies, 10,068 tracked source lines, 103 tracked code files.
- [x] Add and pass the smoke test before source changes. Proof: `npm run smoke` passed.

## Phase 1: Remove Ruchnoy completely
- [x] Delete `/league/ruchnoy` implementation, card, component, bracket/draw/duel/table/PDF code and test code. Proof: `RuchnoyClient.tsx`, `ruchnoy.test.mjs`, and `tests/ruchnoy.spec.ts` deleted; only the redirect remains.
- [x] Remove i18n keys, tests, README/old checklist references, and the league-match mode enum. Proof: repo search has no Ruchnoy code/reference except the redirect and this checklist.
- [x] Redirect `/league/ruchnoy` to `/league`. Proof: local `curl.exe -I` returned 308 with `Location: /league`.
- [x] Re-center the two League cards. Proof: League grid changed to `md:grid-cols-2` with `max-w-4xl`.

## Phase 2: Safe dead-code cleanup
- [x] Build usage map with Knip, depcheck, madge, ESLint, and bundle-analyzer evidence.
- [x] Delete unused components, hooks/utils, dependencies, CSS, assets/fonts, i18n separately. Proof: removed duplicate orphan file/logo and analysis-only `knip`, `depcheck`, `madge`; uncertain candidates remain in Not deleted.
- [x] Maintain `DELETION_LOG.md` and unresolved human-decision list.
- [ ] Remove debugging, TODO stubs, duplicate logos, and unused fallback data. Proof: scan found no app console.log/TODO stubs; one duplicate logo removed. Silent catch blocks and analysis-only packages remain human-review items.

## Phase 3: Registration lite
- [x] Add `AUTH_ENABLED` feature flag and guest-only default behavior. Proof: `.env.example` defaults false; public Navbar/Landing use guest links and auth API rejects when disabled.
- [x] Lazy-load auth only after Continue. Proof: `ContinueModal` is dynamically imported and rendered only when `NEXT_PUBLIC_AUTH_ENABLED=true`.
- [x] Add privacy consent, `/delete`, profile delete action, and localized privacy page. Proof: localized consent text in ContinueModal; `/delete` and authenticated DELETE data removal; privacy delete island.
- [x] Keep external links behind aggregate `/go/<link-id>` counters. Proof: `/go/[linkId]` and `external_link_clicks` RPC migration added; no per-user fields.
- [x] Run and report Go/No-Go gates. Proof: local build/smoke/static/bundle gates pass or are recorded; external Lighthouse/login/20-test/webhook measurements remain unmeasured. Safest default: `AUTH_ENABLED=false`.

## Phase 4: Speed
- [x] Add `/uz`, `/ru`, `/en` routes and remove cookie reads from the root layout/proxy. Proof: build prerendered `/uz`, `/ru`, `/en`; root layout contains no `cookies()`/`headers()` and proxy redirects `/` using Accept-Language.
- [x] Cache small JSON topic question payload. Proof: `/api/questions` wraps `getPublicQuestionsByTopic` in `unstable_cache` with `public-questions` tag, 60-second revalidation, and admin mutations revalidate the tag.
- [x] Keep public route JavaScript chunk budget under 150 KB gzipped. Proof: `npm run check:performance` passed; largest chunk was 70.0 KB gz.
- [x] Add performance budget CI. Proof: `.github/workflows/performance.yml` runs build plus the 150 KB budget.
- [ ] Run final Lighthouse comparison. Proof: `/` 66, `/quiz` 39, `/league` 71; `/` is worse than baseline 82, so gate fails and auth remains disabled.

## Phase 5: Final report
- [x] Produce before/after metrics. Proof: `SLIM_FINAL_REPORT.md`.
- [x] List deleted items and unresolved items. Proof: `DELETION_LOG.md` and final report.
- [x] List unused database tables/columns only, never delete them. Proof: no live database scan; final report explicitly states no objects were listed or changed.
- [x] Report Go/No-Go gate, final auth default, env variables, and open questions. Proof: `SLIM_FINAL_REPORT.md`.
- [x] Re-read this entire request and compare with code. Proof: report contains uncompleted items and explicit open questions rather than claiming completion.
