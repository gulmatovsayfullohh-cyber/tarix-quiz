# Deletion Log

## Phase 2 removals

| Commit | Removed | Why safe | Verification |
|---|---|---|---|
| Pending commit | `knip`, `depcheck`, `madge` | Installed only for Phase 2 usage analysis; no package scripts or runtime imports use them. Repo-wide package search found no script or source reference. | Dependency cleanup passed typecheck, lint, unit tests, build, smoke, and performance budget. |
| `2751a7d` | `app/[fan]/page.tsx`, `app/[fan]/[mavzu]/page.tsx` | Ambiguous dynamic route conflict with `app/[locale]/page.tsx` caused build failure. The old modules only redirected name-based URLs; deletion avoids route ambiguity. | Build passed after deletion; redirect replacement must be completed in proxy/routes for old names and slugs. |
| `0755a0e` | `lib/admin-auth.ts` | Knip reported it as an orphan; repo-wide search found no import or reference. The active server/admin implementation is `lib/auth.ts`, which is protected. | Typecheck, build, unit tests, and smoke passed. |
| `0755a0e` | `public/logo.png` | It is an additional duplicate legacy logo file; runtime references use `/brand/logo.svg`, `/brand/og-image.png`, and manifest icon files. Repo-wide search found no reference to `logo.png`, and `/logo.png` cache config was removed. | Asset search plus typecheck/build/tests/smoke passed. |

## Not deleted, needs a human decision

- `utils/supabase/client.ts` and `utils/supabase/server.ts`: Knip reported them unused, but they contain protected DB-access patterns and may be intended for future authenticated flows. No repo-wide reference was found, so deletion is deferred.
- `public/brand/logo-source.png`: no runtime reference found, but it may be a source/artwork asset and is protected under brand assets; keep.
- `public/sw.js`: protected PWA runtime asset referenced by `PwaRegister.tsx`; keep.
- `SINGLE_SUBJECT_GRADES`, `SPLIT_SUBJECTS`, `dictionaries`, and other Knip export reports: repo search and usage show they are indirectly used or framework-entry exports; keep.
- Database tables/columns: no production DB scan was performed; no database objects are listed or changed.
