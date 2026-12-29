# DESIGN.md: Personal Color Analysis Website

## Design concept: Blush Editorial

A pink beauty-editorial identity: rose milk, blush, raspberry, and deep plum-brown ink. Feminine, soft, and polished, but adult and credible, like a beauty magazine and a color studio. Not a children's app and not a generic AI landing page.

Pink is the brand/UI color. It must never distort the user's actual color result: palette swatches, A/B draping comparisons, and the photo studio sit on neutral white or light grey surrounds so users judge colors accurately. Pink frames the experience; it does not tint the evidence.

## Color tokens

Defined once in `app/globals.css`. Do not invent a new pink palette per component.

| Token | Hex | Use |
| --- | --- | --- |
| `--bg` | `#FFF7F8` | Page background, rose milk |
| `--bg-soft` | `#FDECEF` | Section bands, soft panels |
| `--surface` | `#FFFDFD` | Cards |
| `--surface-pink` | `#FBDCE3` | Highlight panels, selected states, chips |
| `--blush-100` | `#FCE7EC` | Subtle fills, hover backgrounds |
| `--blush-200` | `#F8CDD8` | Borders on pink surfaces, decorative shapes |
| `--blush-300` | `#F2A9BC` | Decorative accents, progress track fill accents |
| `--blush-400` | `#E87A97` | Icons, small accents, chart highlights |
| `--primary` | `#D94F73` | Primary buttons, active states, links on light backgrounds |
| `--primary-hover` | `#BE365B` | Primary button hover/pressed, text on pink fills |
| `--berry` | `#9E2A4B` | Emphasis text, badges, selected rings |
| `--plum-ink` | `#3B1D28` | Main text |
| `--muted` | `#7A5A66` | Secondary text |
| `--line` | `#F1D3DB` | Hairline borders and dividers |
| `--gold` | `#C99A5B` | Tiny sparing accents only: stars, dividers, jewelry section |
| `--neutral-stage` | `#F4F4F5` | Surround for photo draping and A/B color comparisons |
| `--swatch-card` | `#FFFFFF` | Background directly behind palette swatches |

Semantic colors stay semantic, not pink: success green, warning amber, error red. Never use pink alone to mean error or success.

Season accent: on the result page, small accents (season badge, meter fills, share-card frame) may borrow one representative color from the user's season palette. The page chrome stays blush pink so the brand remains recognizable across all 12 results.

## Typography

- Display: **Fraunces** (soft serif), for hero headlines, season names, and section titles. Headlines are plain upright text in one color.
- Body/UI: **Plus Jakarta Sans**, for everything else. It suits the Indonesian audience and stays readable at small sizes.
- HEX codes and scores: **IBM Plex Mono**, small size, letter-spaced.
- Headlines are sentence case, warm and direct. No all-caps shouting except tiny eyebrow labels with wide letter-spacing in `--berry`.

## Shape and texture

- Cards: 20–28px radius, 1px `--line` border, soft pink-tinted shadow such as `0 12px 32px rgba(190, 54, 91, 0.08)`.
- Buttons and chips: fully rounded pills.
- Signature shape: the **arch** (rounded top, straight sides) for the photo frame, palette hero, and season cards. This is the visual motif that makes the site recognizable.
- No decorative ribbons, sparkles, gradient washes or tilted stickers.
- Gradients: none in the layout. Flat `--bg`, `--bg-soft`, `--surface-pink` and white sections only.

## Components

- **Primary button:** `--primary` background, white text, pill, hover `--primary-hover`, slight lift on hover. Minimum height 48px.
- **Secondary button:** white/`--surface` background, `--line` border, `--berry` text.
- **Quiz A/B drape cards:** two large color fields on a `--neutral-stage` panel with white labels underneath. Selected state gets a 3px `--berry` ring plus a check badge. The pink UI stays outside the comparison area.
- **Swatches:** true palette color on a `--swatch-card` white card, color name in `--plum-ink`, HEX in mono `--muted`. Hover lifts the card slightly; click copies HEX and shows a small "HEX copied" toast in `--berry`.
- **Meters:** track `--blush-100`, fill gradient from `--blush-300` to `--primary`, with text labels at both ends. Never rely on the bar alone.
- **Progress:** thin track in `--blush-100`, fill in `--primary`, step label in `--muted`.
- **Badges/chips:** `--surface-pink` background, `--berry` text, pill shape.
- **Photo studio:** arch frame on `--neutral-stage`, pink controls and labels around it, drape colors shown true with no pink overlay, filter, or tint.
- **Share card (1080×1920):** blush pink background, arch-shaped palette panel in white, season name in Fraunces, swatches true to palette, small brand mark at the bottom.

## Layout

- Mobile-first. Most users arrive from TikTok/Instagram on a phone; design 390px first, then scale up.
- Generous whitespace, one clear action per screen during the quiz.
- Landing hero: big serif headline, arch-shaped palette composition beside or below it, primary CTA, and a small trust line about on-device photos.
- Result page leads with the season name and palette before any long explanation.

## Motion

- Gentle fade-and-rise on section entry, soft scale on swatch hover, smooth progress fill.
- No bouncing, spinning, or confetti. Respect `prefers-reduced-motion`.

## Accessibility

- Body text `--plum-ink` on `--bg`; secondary text `--muted` only at sizes where contrast passes.
- White text only on `--primary` or darker pinks.
- Visible focus ring in `--berry` on every interactive element.
- Every color has a name and HEX label; meaning is never carried by color alone.
- Touch targets at least 44px.

## Do / Don't

Do:
- Keep pink soft, layered, and editorial: rose milk backgrounds, blush panels, raspberry actions, plum-brown text.
- Let the user's season palette be the most saturated thing on the result page.
- Use the arch motif consistently.

Don't:
- Don't use hot pink/neon, purple-pink gradients, or pink text on pink backgrounds.
- Don't tint, overlay, or frame drape comparisons and swatches with pink in a way that changes color perception.
- Don't add cartoon stickers, emoji decoration, or childish fonts.
- Don't make every section pink; alternate `--bg`, white, and `--bg-soft` so the pink stays special.

## Implementation notes

- White on `--primary` measures about 3.9:1. That passes WCAG AA only as large bold text, so `.btn-primary` is 19px bold. Smaller filled controls use `--berry`.
- For the same reason, inline text links use `--berry` instead of `--primary`.
- The folds drawn on drape fabric are neutral black/white at low opacity. They change lightness slightly and never hue.
