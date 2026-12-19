# Performance report

## Bundle budget
- Tool: `next build --webpack` + `@next/bundle-analyzer`
- Report: `.next/analyze/client.html`
- Largest measured JavaScript chunk: 67.3 KB gzipped
- Budget: 170 KB gzipped per chunk
- Result: **PASS**

## Mobile Lighthouse
- Environment: local production server, Chrome mobile form factor
- Performance score: not available locally because Lighthouse received `NO_TTI_CPU_IDLE_PERIOD`
- LCP: 2.03 s (target: under 2.5 s)
- CLS: 0.059 (target: under 0.1)
- Note: the dev-server run measured 70/100, 1.8 s LCP and 0.059 CLS. Production trace needs a stable CI/Vercel environment for a reliable final score.

## Verification
- Playwright: 360px Ruchnoy draw, bracket, table and no-wheel check passed.
- Ruchnoy unit tests: 3, 17, 24 and 42 participants passed.
- Question validation: 3/3 passed.
- Production build: passed.
