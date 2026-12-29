import type { SeasonId } from "@/lib/color/types";
import { CENTROIDS } from "./centroids";
import { autumn } from "./season-data/autumn";
import { spring } from "./season-data/spring";
import { summer } from "./season-data/summer";
import { winter } from "./season-data/winter";
import { MAKEUP_CATEGORIES, type MakeupCategory, type MakeupGuide, type Season, type SeasonDraft, type Swatch } from "./season-types";

/** "Color name #AABBCC, Other name #DDEEFF" → swatches. Throws at build time on a typo. */
export function parseSwatches(source: string): Swatch[] {
  return source.split(",").map((part) => {
    const match = /^(.+?) (#[0-9A-F]{6})$/.exec(part.trim());
    if (!match?.[1] || !match[2]) throw new Error(`Invalid swatch: "${part.trim()}"`);
    return { name: match[1], hex: match[2] };
  });
}

function build(draft: SeasonDraft): Season {
  const palette = {
    neutrals: parseSwatches(draft.neutrals),
    main: parseSwatches(draft.main),
    accents: parseSwatches(draft.accents),
  };
  const all = [...palette.neutrals, ...palette.main, ...palette.accents];
  const pick = (name: string): Swatch => {
    const found = all.find((s) => s.name === name.trim());
    if (!found) throw new Error(`${draft.id}: "${name.trim()}" is not in the palette`);
    return found;
  };
  const [white, black, brown] = parseSwatches(draft.alternatives);
  if (!white || !black || !brown) throw new Error(`${draft.id}: needs white, black and brown alternatives`);

  const makeup = Object.fromEntries(
    MAKEUP_CATEGORIES.map((category): [MakeupCategory, MakeupGuide] => {
      const [note, shades] = draft.makeup[category];
      return [category, {
        note,
        shades: parseSwatches(shades).map((shade, i) => ({ ...shade, id: `${draft.id}/${category}/${i + 1}` })),
      }];
    }),
  ) as Record<MakeupCategory, MakeupGuide>;

  return {
    id: draft.id, slug: draft.id, name: draft.name, alternateName: draft.alternateName, family: draft.family,
    tagline: draft.tagline, axisDescription: draft.axisDescription, description: draft.description,
    explanation: draft.explanation, neighbors: draft.neighbors, wearCareful: draft.wearCareful, shopping: draft.shopping,
    centroid: CENTROIDS[draft.id],
    palette,
    alternatives: { white, black, brown },
    careful: parseSwatches(draft.careful),
    makeup,
    hair: { note: draft.hair[0], best: parseSwatches(draft.hair[1]), avoid: parseSwatches(draft.hair[2]) },
    metals: { note: draft.metals[0], best: parseSwatches(draft.metals[1]), careful: draft.metals[2] },
    outfits: draft.outfits.map(([name, colors, note]) => ({ name, colors: colors.split(",").map(pick), note })),
    accent: pick(draft.accent),
  };
}

/** Ordered around the seasonal circle, so each season sits next to its neighbors. */
export const SEASON_LIST: Season[] = [...spring, ...summer, ...autumn, ...winter].map(build);

export const SEASONS = Object.fromEntries(SEASON_LIST.map((s) => [s.id, s])) as Record<SeasonId, Season>;

export const isSeasonId = (value: string): value is SeasonId => Object.hasOwn(SEASONS, value);

export const bestColors = (season: Season): Swatch[] => [
  ...season.palette.neutrals, ...season.palette.main, ...season.palette.accents,
];
