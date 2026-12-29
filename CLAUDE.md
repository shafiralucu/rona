# CLAUDE.md

Rona Personal Analyzer: a personal color analysis site for Indonesian and Southeast Asian users. Static Next.js App Router, TypeScript strict, Tailwind v4. No backend, accounts, analytics, external APIs or environment variables.

## Commands

```
npm run dev          # http://localhost:3000
npm run lint
npm run typecheck
npm run test         # Vitest unit and data tests
npm run build        # required before test:e2e
npm run test:e2e     # Playwright: phone, desktop, safari and screenshots projects
npm run screenshots  # screenshots only, written to screenshots/
```

One unit file: `npx vitest run tests/unit/score.test.ts`. One e2e file on one device: `npx playwright test flow --project=phone`. Set `E2E_PORT` to run two Playwright commands at once.

## Rules

- Do not commit or push unless the user asks.
- UI copy is plain English: short, literal sentences. No slogans, no "not X but Y", no filler reassurance. Keep local terms such as sawo matang, kuning langsat, hijab and kebaya.
- No decorative ribbons, sparkles, gradient washes or italic accent words.
- DESIGN.md is the source of truth for the look. Use the tokens in `app/globals.css`; add no new pinks.
- Never put pink behind or over evidence. Swatches sit on white; comparisons and photos sit on `bg-stage`.
- Photos never leave browser memory. No network call, storage write, serialization or logging in `lib/photo.ts`, `lib/face.ts`, `components/scan/` or `components/studio/`. Face detection models are served from `public/models`, never a CDN. `tests/unit/privacy.test.ts` and the CSP in `lib/csp.ts` enforce this; do not loosen either.
- Skin depth never affects temperature. Olive never affects the season; it is a separate flag.
- The photo test (`/analysis`) is the main test and asks no questions. The question test (`/analysis/questions`) is the fallback. In the question test, jewelry and studio samples are weak signals.
- A photo result is never High confidence. Always keep the daylight and plain white or grey clothes reminder before the camera opens.
- Never judge light quality from skin lightness. That would flag deep skin as a dark photo.
- Always show a runner-up. Confidence is High, Medium or Needs another drape, never a percentage.
- Brand products come only from `data/products.ts`, copied from the brand's own product page with the date. Never add a shade, name or HEX from memory or a review site. Everything else stays a shade family.
- Shade picks are "shades to try", never an exact match. Keep the disclaimer on the test page, the result, the footer and `/guide#disclaimer`.
- Every color shown needs a name and a HEX.

## Architecture

- `data/questions.ts`: quiz questions, axis weights and per-option effects. The only place to tune answers.
- `data/centroids.ts`: season coordinates. An uncalibrated engineering model.
- `data/season-data/*.ts`: palettes as `"Name #AABBCC, ..."` strings. `data/seasons.ts` parses them and throws on typos.
- `lib/color/score.ts`: `analyze(answers, photo)` is pure and returns profile, ranking, confidence, olive flag and contributions.
- `lib/color/explain.ts`: result copy built from the user's own contributions.
- `next.config.ts`: normal server build, or a static export under a subfolder when `GITHUB_PAGES=true`. Prefix hand-written URLs with `BASE_PATH` from `lib/site.ts`; links and the router do it themselves.
- `lib/face.ts`, `lib/face-points.ts`: on-device face landmarks and where colors are sampled.
- `lib/color/scan.ts`: `readScan` reduces a photo to three colors and light warnings; `analyzeScan` scores them. `lib/result.ts` picks which test the result comes from.
- `data/products.ts`, `lib/color/match-makeup.ts`: verified brand shades and how they are picked from the photo and season.
- `lib/storage.ts`: the only localStorage access. Stores answers or measured colors, not computed results, so scoring changes apply to saved results.
- `lib/share/url.ts`: share link holds season and four axis scores in the URL hash.
- `lib/share/cards.ts`: canvas PNG cards.
- `lib/photo.ts`, `components/scan/`, `components/studio/`: in-memory camera capture, photo decoding, draping and sampling.

## When changing things

- Scoring or question changes: update `tests/unit/personas.ts` and `docs/color-system.md`.
- Renaming a question or option id drops that saved answer for returning users (`cleanAnswers`). Bump the storage key for bigger changes.
- Palette changes: the data test checks counts, HEX format, duplicates and that palettes still follow their axes.
