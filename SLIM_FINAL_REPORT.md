# Slim-Down and Speed Pass — Final Report

## Branch and safety

- New branch: `cleanup/slim`
- Restore tag: `pre-cleanup`
- No push to `main`
- Production database: untouched
- Production data: untouched
- Database migrations: only an additive `external_link_clicks` migration was added

## Before/after

| Metric | Before | After |
|---|---:|---:|
| Runtime dependencies | 10 | 10 |
| Development dependencies | 13 | 13 |
| Direct dependencies | 23 | 23 |
| Tracked code files | 103 | 104 |
| Tracked source lines | 10,068 | 9,631 |
| Lighthouse `/` | 82 | 66 |
| Lighthouse `/quiz` | 39 | 39 |
| Lighthouse `/league` | 71 | 71 |
| Largest measured JS chunk | Not route-attributed at baseline | 70.0 KB gz |
| `/`, `/grades/8`, `/quiz`, `/league` route JS | Not captured at baseline | 128.4 KB gz each |
| 150 KB JS chunk budget | Not configured | Passed |

Build evidence:

- Baseline build had 27 app routes and no static public grade/league routes.
- Final build statically prerendered `/`, `/grades`, `/league`, `/league/free`, `/league/pro`, `/privacy`, `/quiz`, and `/uz`, `/ru`, `/en`.
- The build route table also showed dynamic admin/API routes as expected.

## Deleted

See [DELETION_LOG.md](./DELETION_LOG.md) for commit hashes and verification.

Confirmed:

- Ruchnoy route implementation and component
- Ruchnoy unit/browser tests
- Ruchnoy i18n blocks and API enum
- Duplicate `lib/admin-auth.ts`
- Duplicate `public/logo.png`
- Legacy `[fan]` dynamic route modules removed to resolve route ambiguity

## Not deleted, needs human decision

- `utils/supabase/client.ts` and `utils/supabase/server.ts`
- `public/brand/logo-source.png`
- `public/sw.js`
- Existing unused/fallback and export candidates reported by tools
- Legacy name-based URL redirect behavior for `[fan]` and `[fan]/[mavzu]`

## Database objects

No database object was listed or changed in a live database. No table or column was dropped. An additive migration for aggregated external-link counts was added:

- `public.external_link_clicks`
- `public.increment_external_link_click(text)`

## Go/No-Go gate

| Item | Result |
|---|---|
| Lighthouse `/` not worse | FAIL: 66 after vs 82 baseline |
| `/quiz` not worse | PASS: 39 vs 39 |
| `/league` not worse | PASS: 71 vs 71 |
| Public routes static/ISR | PASS: build shows static/ISR public pages |
| No cookies/headers in root layout | PASS: root layout and proxy contain no cookie/header reads |
| Auth JS absent in guest bundles | PASS for built guest default: public route root chunks contain no auth endpoint/modal strings; auth modal is dynamic and `NEXT_PUBLIC_AUTH_ENABLED=false` |
| Webhook under 1.5 s | Not measured against production |
| Login round trip p95 | Not measured: Telegram credentials unavailable |
| 20 consecutive test logins | Not measured: Telegram credentials unavailable |

## Final AUTH_ENABLED default

`AUTH_ENABLED=false`

`NEXT_PUBLIC_AUTH_ENABLED=false`

Keep the Telegram code dormant. The gate fails locally on the landing Lighthouse score and cannot be externally proven without Telegram/deployment credentials.

## Environment variables

- `AUTH_ENABLED=false`
- `NEXT_PUBLIC_AUTH_ENABLED=false`
- `TELEGRAM_RESULT_MESSAGES=false`
- Existing `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_BOT_USERNAME`, Supabase variables, and `ADMIN_TOKEN` remain unchanged.

## Open questions
- Legacy one- and two-segment name URLs now receive proxy 308 redirects; slugs should be verified against real historical topic data.
- Is `/privacy` sufficient for all locale requirements, or must it use the same `/uz`, `/ru`, `/en` prefix model?
- Was the landing Lighthouse fall caused by the dev-server/environment baseline and should production testing be repeated?
- Which unused Supabase helpers/assets should be deleted after explicit human approval?
- No live database scan was performed, so no unused production tables or columns can be claimed.
