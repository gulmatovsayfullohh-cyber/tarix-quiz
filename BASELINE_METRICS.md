# Pre-Cleanup Baseline Metrics

Captured on branch `cleanup/slim` before source changes. The build used commit `065360f`.

## Direct dependencies

- Runtime dependencies: 10
- Development dependencies: 13
- Direct dependencies: 23

## Source size

- Tracked code files: 103
- Tracked source lines: 10,068

## Next.js build routes

The build route table showed 27 app routes: most public and API routes are dynamic; only `/manifest.webmanifest` is statically prerendered. `/` and `/grades/8` are dynamic under the current build.

## Bundle analyzer

- `client.html`: 398,417 bytes
- `edge.html`: 274,799 bytes
- `nodejs.html`: 543,679 bytes

Reports: `.next/analyze/client.html`, `.next/analyze/edge.html`, `.next/analyze/nodejs.html`.

## Lighthouse mobile

- `/`: 82
- `/grades/8`: 72
- `/quiz`: 39
- `/league`: 71

## After-cleanup Lighthouse mobile

- `/`: 66
- `/quiz`: 39
- `/league`: 71

The landing route is worse than baseline and fails the local no-worse gate.
