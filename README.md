# Rona Personal Analyzer

Personal color analysis for Indonesian and Southeast Asian users. Users take a photo with a phone or webcam, or upload one, and get a season, a runner-up, a confidence level and an explanation based on the colors in the photo. Everything is read in the browser. A question test is available for people who prefer no photo.

Everything is static. There is no backend, login, analytics or API key, and no environment variables to set.

## Setup

Requires Node.js 20.9 or newer.

```
npm install
npx playwright install chromium webkit
npm run dev
```

Open http://localhost:3000. The Playwright install is needed only for end-to-end tests.

## Checks

```
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

`test:e2e` starts the production build on port 3217, so build first. It covers a phone and a desktop viewport in Chromium, and an iPhone in WebKit (Safari's engine), and writes images to `screenshots/`. To run only the images, use `npm run screenshots`.

## Production

```
npm run build
npm run start
```

**Vercel:** import the repository and keep the defaults. Vercel provides the production domain at build time, which the sitemap and Open Graph tags use.

**GitHub Pages:** `.github/workflows/pages.yml` tests, builds and publishes every push to `main`. Turn it on once under Settings, Pages, Source: GitHub Actions. That build is a static export served from a subfolder, and the security policy goes in a meta tag because Pages cannot send headers.

**Other hosts:** any Node host that can run `next start` works. Set `SITE_URL` to your address when building, otherwise the sitemap and social tags point to localhost.

Fonts are downloaded from Google once at build time and then served from your own domain, so building needs internet access. Visitors never contact Google.

## Camera on a phone

Browsers allow a live camera only on `https` sites and on `localhost`. On a deployed https site the camera opens in the page. If you open the site from a phone through a local network address such as `http://192.168.x.x:3000`, the button opens the phone's own camera app instead.

## Privacy

- The camera and uploaded photos are read in browser memory and never uploaded, stored or logged.
- The Content Security Policy in `lib/csp.ts` makes the browser refuse connections to other origins.
- Tests scan the source for network and storage calls, and watch every request while a photo is in use.
- After a photo test, three average colors and the failed light checks are kept in `localStorage`. Quiz answers also stay there. If the user adds photo samples, two derived numbers are stored with them.
- Share links hold the season and four scores in the URL hash, which browsers do not send to the server.

## Dependencies

| Package | Why |
| --- | --- |
| `next`, `react`, `react-dom` | Framework, static pages, fonts and social image |
| `@vladmandic/face-api` | Finds the face on the device. Loaded only when a photo is read. Its two models (550 KB) are copied to `public/models` |
| `typescript`, `@types/*` | Strict types |
| `tailwindcss`, `@tailwindcss/postcss` | Styling from the tokens in DESIGN.md |
| `eslint`, `eslint-config-next` | Linting with Next.js, React and accessibility rules |
| `vitest` | Unit and data tests |
| `@playwright/test` | End-to-end tests and screenshots |
| `@axe-core/playwright` | Automated accessibility checks |

Only the first two rows ship to users. TypeScript is held at 5.9 and ESLint at 9 because the lint packages do not support newer majors yet.

## Documentation

- [DESIGN.md](DESIGN.md): visual rules
- [docs/PRD.md](docs/PRD.md): scope, flow and assumptions
- [docs/color-system.md](docs/color-system.md): theory, scoring and limitations
- [CLAUDE.md](CLAUDE.md): rules for working on the code
