# Top History Fix and Polish Checklist

Status rule: leave an item unchecked until its stated behavior has direct verification. Record the command, route, screenshot, or external evidence beside the item. Screenshots for visual routes must include 1920x1080, 1366x768, and 390x844.

## 1. Database connection
- [x] Keep `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`; prove the service-role key is server-only and never serialized to the browser. Proof: `server-only` guard; 4 Supabase config unit tests; checked `.next/static` without finding the key name or configured value.
- [x] Update `.env.example` and README with exact Vercel steps: set variables, redeploy, run migrations, press “import base questions”. Proof: reviewed `.env.example` and README migration/import instructions.
- [ ] Admin connection banner identifies the missing variable(s) without displaying any variable value. Proof: pending.
- [ ] Verify a question created on device A appears on device B within seconds. Proof: requires configured production DB and two devices; pending.
- [ ] Verify quiz, league, and topic pages read database records, not local fallback records. Proof: pending.
- [ ] Verify a graceful fallback only when the database is unavailable. Proof: pending.

## 2. Quiz screen
- [x] Render four large answer buttons in a 2x2 desktop grid and stack them on phones. Proof: local Playwright flow showed four buttons; `fix-evidence/quiz-1920x1080.png`, `quiz-1366x768.png`, `quiz-390x844.png`.
- [x] Answer buttons have at least 64px height, 2px `--line` border, `--block` fill, offset shadow, and clear spacing. Proof: `app/globals.css` `.quiz-opt-btn`; screenshots above.
- [x] Each answer has an A/B/C/D badge with `--block-strong` fill, bold white/off-white text, and spacing from its answer. Proof: `.quiz-letter` styles and screenshots above.
- [x] Add hover, focus, pressed, and selected states. Proof: CSS hover/focus/active styles and selected answer state observed in local Playwright test.
- [x] Support A-D keyboard answers using `event.code`, including Cyrillic/Uzbek layouts. Proof: `lib/quiz-controls.test.mjs` (2/2); physical `KeyA` submitted successfully in browser test.
- [x] After selection, show correct as `--start`, wrong as `#FECACA`, pause briefly, then advance. Proof: state styles in `app/globals.css`; browser test returned HTTP 200 and advanced from 1/5 to 2/5 after 1.2s.
- [x] Preserve randomized option order for each attempt. Proof: `lib/quiz-store.ts` shuffles question order and options; local fallback quiz flow loaded and rendered.
- [x] Remove excess empty space below the question card and vertically balance the quiz. Proof: 1366x768 and 390x844 screenshots above.

## 3. Team mode — `/league/free`
- [x] Make a full-screen projector stage with no page scroll at 1366x768 or 1920x1080. Proof: `team-duel.spec.ts` asserts document height at both sizes.
- [x] Add a centered 3px `--line` vertical divider with small rhombus ornaments at both ends. Proof: [`team-stage-1920x1080.png`](./fix-evidence/team-stage-1920x1080.png) and [`team-stage-1366x768.png`](./fix-evidence/team-stage-1366x768.png).
- [x] Center a readable question card on the stage and divider axis; use `clamp(24px, 3vw, 44px)` question text. Proof: desktop stage screenshots above.
- [x] Show translated question count, topic, central score (`A 0 : 0 B`), and thin progress bar above/in the center. Proof: stage screenshots and `test:i18n` key-parity test.
- [x] Build Team A and Team B panels with editable names, scores, and four answer buttons each. Proof: browser test fills team names and asserts the two panels.
- [x] Show the same four answers in a separately shuffled order for each team. Proof: browser test asserts both option lists differ while each has the same fixture answers.
- [x] Map Team A to `KeyA`, `KeyS`, `KeyD`, `KeyF`; map Team B to `KeyJ`, `KeyK`, `KeyL`, `Semicolon`; display physical key labels and support click/tap. Proof: `test:team-duel` covers all eight physical codes; browser test presses `KeyA` and clicks a Team B answer.
- [x] Measure each response with `performance.now()` from question display. Proof: the stage timer and answer handler share the per-question timestamp; browser test verifies the configured countdown.
- [x] Lock a submitted team panel and show translated “Javob qabul qilindi”; do not reveal correctness until both answer or a configurable 20-second timeout. Proof: browser test confirms no correctness reveal after Team A answers, then tests timeout reveal at the configurable 10-second setting (20 seconds is the default).
- [x] Score correct +1; if both correct, faster team receives +2 instead; wrong receives -1 even when faster. Proof: `test:team-duel` covers fastest, simultaneous, wrong, and timed-out cases; browser test sees +2/+1.
- [x] On reveal, show correct `--start`, wrong `#FECACA`, floating +1/+2/-1 labels, and count scores upward. Proof: `team-duel.spec.ts` asserts correct answer reveal and floating labels; `AnimatedScore` animates scoreboard changes.
- [x] Support Space/Enter to continue after reveal. Proof: browser test advances with Space; the keyboard handler also maps Enter.
- [x] Add final winner/draw screen, CSS-only light celebration, Play again, and Back actions. Proof: browser test reaches final screen and asserts celebration, Play again, and Back controls.
- [x] Before play, provide grade → subject → topic picker, question count, and optional team names. Proof: browser flow selects a topic, enters names, and starts with its available question count.
- [x] On mobile, stack team panels and make the divider horizontal. Proof: [`team-stage-390x844.png`](./fix-evidence/team-stage-390x844.png); browser test checks horizontal divider height and no horizontal overflow.
- [x] Capture stage screenshots at 1920x1080, 1366x768, and 390x844. Proof: the three `team-stage-*.png` files in `fix-evidence/`.

## 4. League flow
- [x] Add a shared topic picker before Bamboozle, Our site, and With registration; the selected topic must reach the mode. Proof: `team-duel.spec.ts` selects a topic before free-mode choices; `league-topic-picker.spec.ts` selects a topic before a registration platform and verifies its URL.
- [x] Show “We recommend Bamboozle” only once. Proof: `team-duel.spec.ts` asserts exactly one recommendation after topic selection; only one rendered reference remains.
- [x] Correct the Ruchnoy subtitle and provide its own EN/RU/UZ description. Proof: the Russian browser test checks the Ruchnoy-specific subtitle; translation key parity test covers all three locales.
- [x] Translate the Duel tab: EN “Duel”, RU “Дуэль”, UZ “Duel”. Proof: the Russian browser test asserts “Дуэль”; locale dictionaries contain the specified EN/UZ labels.

## 5. Data and routes
- [x] Add a script that scans all text columns and seed files for `вЂ`, `Ð`, `Ã`, `Ä`, and `Ñ`, repairs UTF-8/CP1251 mojibake, normalizes apostrophes consistently, and reports changed rows. Proof: `npm run repair:mojibake` dry-run found one seed file/17 affected lines; `npm run repair:mojibake -- --write` repaired those seed lines; `lib/mojibake.test.mjs` passes 2/2. Database mode is documented but not run against Supabase.
- [ ] Ensure source files, seeds, and API responses use UTF-8 and correct response `Content-Type`. Proof: pending.
- [x] Add an automated test/CI check that fails when suspicious mojibake sequences remain. Proof: `npm run test:mojibake` failed with the 17 seed locations before repair and passes after; `.github/workflows/mojibake.yml` runs the scan on pushes and pull requests.
- [ ] Replace name-based topic URLs with language-independent slug/ID routes such as `/grades/8/uzbekiston-tarixi/<topic-slug>`. Proof: pending.
- [ ] Add slug columns, migrate existing records, and permanently redirect old URLs (301). Proof: pending.
- [ ] Verify changing language does not break the current route. Proof: pending.
- [x] Verify private-window `/admin` returns Access denied and every admin API independently verifies the server-side session. Proof: `tests/admin-auth.spec.ts` verifies the unauthenticated page, `/api/admin/session` status, and 11 protected API method/route combinations return 401.
- [ ] When an admin session is active, show the user's name/avatar menu rather than “Guest”; show Continue to guests. Proof: pending.

## 6. Palette and brand
- [ ] Restrict brand colors to `--bg #FAF8FF`, `--rhombus #EDE9FE`, `--block #C4B5FD`, `--block-strong #8B5CF6`, `--start #A7F3D0`, `--line #3B3154`, plus wrong-answer `#FECACA`. Proof: pending.
- [ ] Remove orange, pure black, and pure white from Hero mockups, Solo test, Leagues, Earn (including translated “+10 pts”), and bottom CTA. Proof: pending.
- [ ] Recolor the “Проверьте свои знания” section heading and “Начать тест” button to the palette; primary CTA uses `--block-strong`, start actions use `--start`. Proof: pending.
- [ ] Make the background rhombus pattern visible but subtle, approximately 48px tiles, using `--rhombus` on `--bg`. Proof: pending.
- [ ] Use the navbar SVG mark plus “Top History” wordmark consistently; replace the different square TOP HISTORY footer logo. Proof: pending.
- [ ] Add `html` scroll padding and section scroll margins so sticky headers do not hide badges or back buttons. Proof: pending.
- [ ] Capture landing/brand screenshots at 1920x1080, 1366x768, and 390x844. Proof: pending.

## 7. Screen-by-screen polish
- [ ] Subject cards (`/grades/8`) have equal height and aligned titles; translate “Open topics” instead of “Start solo test”. Proof: pending.
- [ ] Topic start screen uses a centered card, segmented question-count control limited to available counts plus All, prominent `--start` Start button, and Back link. Proof: pending.
- [ ] Remove white option cards from the topic start screen. Proof: pending.
- [ ] Admin filter search input has usable width; translate “All Grades” and every other English leftover. Proof: pending.
- [ ] When the selected UI language has no questions for a topic, show a small translated notice that questions are currently in Uzbek rather than silently mixing languages. Proof: pending.
- [ ] Capture subject, topic start, and admin screenshots at 1920x1080, 1366x768, and 390x844. Proof: pending.

## 8. i18n audit
- [ ] Find and localize all hardcoded UI strings, including “Guest”, “All Grades”, “2 Groups”, “pts”, and “Duel”. Proof: pending.
- [x] Add an automated test that every translation key exists in UZ, RU, and EN. Proof: `npm run test:i18n` passes; compares nested key paths for all three locale dictionaries.
- [ ] Add an automated check against hardcoded user-visible UI text. Proof: pending.
- [x] Resolve language from the request cookie on the server so first paint uses the correct language without an English Guest flash. Proof: Playwright `language-cookie.spec.ts` verifies the raw first HTTP response has `lang="ru"` and Russian UI text, with no English Guest label.

## 9. Animations and loading states
- [ ] Use only transform/opacity animations, 150–300ms, `cubic-bezier(.2,.8,.2,1)`, respect reduced motion, avoid animation libraries/layout shifts, use View Transitions with fallback, and limit `will-change` to active animations. Proof: pending.
- [ ] Add a first-load hero skeleton (after 150ms), thin route-change progress bar, and grade → subject → topic prefetching. Proof: pending.
- [ ] Add matching subject/topic/topic-start skeletons and staggered fade-in (30ms, maximum 10 items). Proof: pending.
- [ ] Add quiz loading skeleton, 0.97 answer press, correct pop, 300ms wrong shake, CSS timer transition, and question transition. Proof: pending.
- [ ] Add results score/accuracy count-up and sequentially rising cards. Proof: pending.
- [ ] Add team-stage slide-in, locked-panel animation, floating score labels, score count-up, and CSS-only winner celebration. Proof: pending.
- [ ] Add Ruchnoy one-by-one pair reveal, participant cell transition, connector stroke-dashoffset animation, and PDF preparation skeleton/message. Proof: pending.
- [ ] Add Telegram waiting screen with CSS torch flame, three clear steps, five-minute token countdown, and Try again. Proof: pending.
- [ ] Add admin row skeletons, optimistic add/delete with Saved toast, Save-button spinner, and bulk-import progress. Proof: pending.
- [ ] For requests over one second, show translated “Yuklanmoqda...” with flame animation and cached data first (stale-while-revalidate). Proof: pending.
- [ ] Use `content-visibility:auto` for long lists, virtualization for admin tables, and no backdrop-filter/blur. Proof: pending.

## 10. Final verification
- [ ] Verify landing → Continue → quiz across all grades → results. Proof: pending.
- [ ] Verify every League mode. Proof: pending.
- [ ] Verify admin question creation and visibility from a second device. Proof: requires configured production DB and two devices; pending.
- [ ] Run mobile Lighthouse and reach score 90+. Proof: pending.
- [ ] Confirm no browser console errors or hydration warnings on critical routes. Proof: pending.
- [ ] Capture required 1920x1080, 1366x768, and 390x844 screenshots for changed screens and record their paths. Proof: pending.
- [ ] Re-read this complete checklist and list any blocked items/open questions without marking them done. Proof: pending.
