# Color system and scoring

There is no single official standard for personal color. Studios differ in fabrics, lighting, names and boundaries. The coordinates and weights here are an initial engineering model that needs calibration against real draping results. They are not an official Sci/ART measurement.

## Where the ideas come from

| Source | What this project takes from it |
| --- | --- |
| Albert Munsell | Hue, value and chroma as separate dimensions. Our three axes are temperature, value and chroma. |
| Johannes Itten | The observation that people suit color groups he related to seasons, and thinking in contrasts. |
| Suzanne Caygill | Seasonal palettes built around an individual's natural coloring. |
| Carole Jackson | The popular four-season system of the 1980s. |
| Kathryn Kalisz, Sci/ART | Twelve tones organized with Munsell's dimensions, and draping as the test. |
| Korean personal color | Close attention to soft versus bright, contrast, and practical makeup advice. |

This is a summary for product decisions, not an academic history.

## Axes

Every axis runs from -1 to +1.

| Axis | -1 | +1 | Used for distance |
| --- | --- | --- | --- |
| Temperature | cool | warm | yes |
| Value | deep | light | yes |
| Chroma | soft | bright | yes |
| Contrast | low | high | no, reported only |

Contrast answers also carry a small chroma effect, because strong natural contrast tends to support clearer color.

## Centroids

| Season | Temperature | Value | Chroma |
| --- | --- | --- | --- |
| Light Spring | 0.40 | 0.80 | 0.20 |
| Warm Spring | 0.85 | 0.25 | 0.45 |
| Bright Spring | 0.35 | 0.10 | 0.90 |
| Light Summer | -0.40 | 0.80 | -0.20 |
| Cool Summer | -0.85 | 0.25 | -0.35 |
| Soft Summer | -0.30 | 0.00 | -0.85 |
| Soft Autumn | 0.30 | 0.00 | -0.85 |
| Warm Autumn | 0.85 | -0.25 | -0.35 |
| Deep Autumn | 0.40 | -0.80 | -0.10 |
| Deep Winter | -0.40 | -0.80 | 0.20 |
| Cool Winter | -0.85 | -0.25 | 0.50 |
| Bright Winter | -0.35 | 0.00 | 0.90 |

## From a photo to a season

This is the main test. A face detector finds 68 landmarks on the device, and small patches are averaged:

| Reading | Where |
| --- | --- |
| Skin | Both cheeks, plus forehead and chin if they match the cheeks. This drops hair, hijab edges and beards. |
| Brows, eyes | The darker pixels only, to skip skin, eye white and reflections. |
| Top | A light, neutral patch under the chin. At least three patches must agree, so a wall or a strap over skin is not mistaken for a white top. |

If the top is white or grey, per-channel gains make it neutral and the same gains correct the skin, brows and eyes. Skin, dark fabric and colored fabric are refused: the top has to be clearly less colorful than the skin and may only be tinted yellow or blue, as real lamps and daylight do.

| Axis | Formula, each part limited to -1..1 |
| --- | --- |
| Temperature | (skin hue angle - 58) / 13, multiplied by 0.6 without a light reference |
| Value | 0.8 × (skin L* - 58) / 18 + 0.2 × (brow and eye L* - 26) / 14 |
| Chroma | 0.6 × contrast + 0.4 × (skin chroma - 24) / 8 |
| Contrast | (skin L* - brow and eye L* - 36) / 20 |

These centers and ranges are estimates. They were checked only by simulating plausible colors: all 12 seasons are reachable, and dark brows and eyes do not push most results to Deep or Winter. They have not been compared with real draping.

The page warns about a dark photo, overexposed skin, uneven light, strongly colored light, a missing white or grey top, a small face, and unreadable brows or eyes. Darkness is judged from the brightest parts of the whole photo, never from skin. Each warning lowers consistency by 0.1 from 0.6, so a photo never reaches High and two warnings give Needs another drape. A missing light reference counts twice, so that alone asks for a new photo.

Olive is shown as possible when corrected skin has little red (a* below 9, b* above 16). It does not change the season.

Cream or beige clothes that the user confirms as white make skin look cooler than it is. The page asks for this directly.

## From answers to a season

The test without a photo.

Each question has a weight per axis, and each option has an effect from -1 to +1 (`data/questions.ts`).

```
axis score = sum(effect × strength × weight) / sum(weight)
```

- **Strength:** "Slight" halves the effect but keeps the full weight, so a slight difference pulls toward the middle.
- **Unsure:** counts as effect 0 at half weight. "Both look the same" is mild evidence for the middle, not missing data.
- **Skipped hair:** removed entirely, so it neither shifts the result nor lowers confidence.

The season is the centroid with the smallest Euclidean distance over the first three axes. The second closest is the runner-up.

Maximum weight per axis when hair is answered:

| Axis | Draping | Features | Share from draping |
| --- | --- | --- | --- |
| Temperature | 5.9 | 1.65 | 78% |
| Value | 3.5 | 1.3 | 73% |
| Chroma | 4.2 | 1.1 | 79% |

## Rules that protect against common mistakes

- **Skin depth has no temperature weight.** A test changes only skin depth and requires the same temperature.
- **Dark hair and eyes are the baseline.** Brown black hair contributes only -0.25 to value, at weight 0.4. Otherwise nearly every Indonesian user would become Deep or Winter.
- **Gold versus silver has weight 0.25** and is labelled weak in the UI. The vein test is not used.

## Olive

Olive is a separate flag with its own small score:

| Answer | Points |
| --- | --- |
| Sees an olive cast clearly | 1.0 |
| Sees it sometimes | 0.5 |
| Foundation turns grey | 0.5 |
| Foundation turns orange or pink | 0.25 |

From 0.5 the result says olive is possible, from 1.0 likely. The flag changes foundation advice only. It never moves the season, and someone can be olive and warm, cool or neutral.

## Neutral

If temperature is between -0.22 and +0.22, the result says the undertone leans neutral and that value and chroma matter more than a warm or cool label.

## Confidence

Two numbers are used:

- **Margin:** distance to the runner-up minus distance to the primary season.
- **Consistency:** average agreement per axis (1 when all signals point the same way, 0 when they cancel out), reduced by the share of unsure answers.

| Label | Rule |
| --- | --- |
| High | margin at least 0.14 and consistency at least 0.62 |
| Needs another drape | margin below 0.05 or consistency below 0.42 |
| Medium | everything else |

These thresholds were set by judgment and checked with simulated answers, not real users. In that simulation about half of results were High and one in six Needs another drape. "High" describes the answers, not a proven match rate.

## Photo samples in the question test

1. The user marks points by hand. Each sample averages a small square after dropping its darkest and lightest fifth.
2. If white paper is marked, per-channel gains in linear light make it neutral. Samples that are too dark, clipped or strongly tinted are refused.
3. sRGB is converted to CIELAB with a D65 white point.
4. Skin hue angle, from at least two skin points, gives a temperature hint. The lightness gap between skin and hair or iris gives a contrast hint.

Each hint has weight 0.4. The quiz carries about 7.5 for temperature and 2.8 for contrast, and contrast does not affect the season. A test requires the temperature shift to stay below 0.13. The skin hue range that maps to cool and warm is an estimate.

## Known limitations

- No calibration against professional draping yet. That is the most important next step.
- Screens differ. Night mode, True Tone and cheap panels shift every comparison.
- Phone cameras apply white balance, skin smoothing and tone mapping before we see a pixel. One paper sample cannot undo that.
- Uneven light, makeup, tanning and dyed hair affect both what users see and what they sample.
- Self-assessment is subjective. People often choose the color they like.
- Palettes were composed by hand to match the axes. Tests check order and separation, not beauty.
- HEX values are screen colors. Fabric and lipstick will differ.

## Calibrating later

Collect quiz answers with consent alongside a studio result for at least a few dozen people per season family, across skin depths and including olive skin. Fit the centroids and weights, keep a held-out group, then set the confidence thresholds from the observed match rate.

## From a result to makeup shades

`lib/color/match-makeup.ts` suggests real shades from `data/products.ts`. Names and color codes were copied from the Make Over and Somethinc product pages. They are website swatches, not measurements.

- Base: Make Over codes carry undertone (W, N, C) and depth (first digit, 0 to 7). Skin lightness picks the depth using `LEVEL_L`, an uncalibrated estimate. Measured temperature picks the letter. No white reference, possible olive skin or a temperature near zero all give N. The next lighter and darker steps are shown because exposure can shift lightness by a step.
- Lipstick and blush: the smallest CIELAB distance to the season's shade families, up to 20. At most two per brand, each near a different family. Lipsticks lighter than the measured skin are left out. Blush is sheer, so it may be up to 8 L* lighter.
- Without a photo there is no base suggestion.
