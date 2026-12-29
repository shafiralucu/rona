import type { Answers, Axis, Profile } from "@/lib/color/types";

export type Fabric = { name: string; hex: string };

export type Option = {
  id: string;
  label: string;
  description?: string;
  /** Small illustrative chips. Never the only carrier of meaning: label and description repeat it. */
  chips?: Fabric[];
  effects: Partial<Profile>;
  /** Contribution to the separate olive flag. Never feeds temperature. */
  olive?: number;
  /** A clause for features, or "x over y" for drapes. See lib/color/explain.ts. */
  reason: string;
  unsure?: boolean;
};

export type Question = {
  id: string;
  kind: "context" | "feature" | "drape";
  section: string;
  title: string;
  help: string;
  /** Known to be unreliable; labelled as such in the UI and given little weight. */
  weak?: boolean;
  weights: Partial<Record<Axis, number>>;
  options: Option[];
  /** For drape questions the first two options are these fabrics. */
  fabrics?: [Fabric, Fabric];
  skip?: (answers: Answers) => boolean;
};

const unsure = (label = "Not sure"): Option => ({
  id: "unsure", label, effects: {}, reason: "you were not sure about this one", unsure: true,
});

type DrapeInput = {
  id: string;
  title: string;
  weights: Question["weights"];
  a: Fabric & { effects: Partial<Profile> };
  b: Fabric & { effects: Partial<Profile> };
};

const drape = ({ id, title, weights, a, b }: DrapeInput): Question => ({
  id, title, weights, kind: "drape", section: "Color comparison",
  help: "Which one makes your skin look clearer, more even and less tired? Ignore which color you like more.",
  fabrics: [{ name: a.name, hex: a.hex }, { name: b.name, hex: b.hex }],
  options: [
    { id: "a", label: a.name, effects: a.effects, reason: `${a.name.toLowerCase()} over ${b.name.toLowerCase()}` },
    { id: "b", label: b.name, effects: b.effects, reason: `${b.name.toLowerCase()} over ${a.name.toLowerCase()}` },
    unsure("They look the same / not sure"),
  ],
});

export const QUESTIONS: Question[] = [
  {
    id: "hair-context", kind: "context", section: "About you", weights: {},
    title: "What is your hair like right now?",
    help: "Hair is optional. If it is covered or dyed, the test relies on the colors near your face.",
    options: [
      { id: "natural", label: "Natural color", description: "Not dyed, or the roots are clearly visible", effects: {}, reason: "" },
      { id: "dyed", label: "Dyed, but I remember my natural color", description: "Answer with your natural color later", effects: {}, reason: "" },
      { id: "hijab", label: "I wear a hijab, skip the hair question", description: "For the comparisons, wear a white or neutral grey hijab, or take it off somewhere private", effects: {}, reason: "" },
      { id: "skip", label: "I don't remember or prefer not to say", description: "The hair question will be skipped", effects: {}, reason: "" },
    ],
  },
  {
    id: "skin-depth", kind: "feature", section: "Natural features",
    title: "How light or deep is your facial skin?",
    help: "This is about depth only. Every depth can be warm, cool, neutral or olive, so each option shows one of each.",
    weights: { value: 0.5 },
    options: [
      { id: "very-light", label: "Very light", chips: [{ name: "warm", hex: "#F8DFC4" }, { name: "cool", hex: "#F6DAD2" }, { name: "neutral", hex: "#F5DCCB" }, { name: "olive", hex: "#EBDDBD" }], effects: { value: 0.7 }, reason: "your skin is very light" },
      { id: "light", label: "Light", chips: [{ name: "warm", hex: "#EFC9A2" }, { name: "cool", hex: "#EBC2B1" }, { name: "neutral", hex: "#EBC5AA" }, { name: "olive", hex: "#DDC59A" }], effects: { value: 0.45 }, reason: "your skin is light" },
      { id: "light-medium", label: "Light to medium", description: "Often called kuning langsat", chips: [{ name: "warm", hex: "#DDAE7F" }, { name: "cool", hex: "#D7A78F" }, { name: "neutral", hex: "#D9AA87" }, { name: "olive", hex: "#C7AA78" }], effects: { value: 0.15 }, reason: "your skin is light to medium" },
      { id: "medium", label: "Medium", chips: [{ name: "warm", hex: "#C48C5B" }, { name: "cool", hex: "#BB856B" }, { name: "neutral", hex: "#BF8963" }, { name: "olive", hex: "#AA8A57" }], effects: { value: -0.15 }, reason: "your skin is medium" },
      { id: "tan", label: "Medium to deep", description: "Often called sawo matang", chips: [{ name: "warm", hex: "#9C6538" }, { name: "cool", hex: "#935E49" }, { name: "neutral", hex: "#976240" }, { name: "olive", hex: "#836539" }], effects: { value: -0.45 }, reason: "your skin is medium to deep" },
      { id: "deep", label: "Deep", chips: [{ name: "warm", hex: "#6B3F22" }, { name: "cool", hex: "#623A30" }, { name: "neutral", hex: "#663C29" }, { name: "olive", hex: "#574023" }], effects: { value: -0.7 }, reason: "your skin is deep" },
      unsure(),
    ],
  },
  {
    id: "hair", kind: "feature", section: "Natural features",
    title: "What color is your natural hair in sunlight?",
    help: "Most Indonesian hair looks black indoors. The tint you see in sunlight tells you more.",
    weights: { value: 0.4, temperature: 0.4, chroma: 0.2, contrast: 0.4 },
    skip: (answers) => ["hijab", "skip"].includes(answers["hair-context"]?.option ?? ""),
    options: [
      { id: "blue-black", label: "Solid black", description: "Looks bluish or stays black in the sun", chips: [{ name: "Blue black", hex: "#15161B" }], effects: { value: -0.6, temperature: -0.4, chroma: 0.4, contrast: 0.7 }, reason: "your natural hair is solid black" },
      { id: "brown-black", label: "Brown black", description: "Black, with a brown tint in the sun", chips: [{ name: "Brown black", hex: "#2A1F1B" }], effects: { value: -0.25, contrast: 0.3 }, reason: "your natural hair is brown black" },
      { id: "ash-brown", label: "Ash brown", description: "Brown with no red or gold tint", chips: [{ name: "Ash brown", hex: "#5B4F49" }], effects: { value: 0.2, temperature: -0.5, chroma: -0.6, contrast: -0.4 }, reason: "your natural hair is ash brown" },
      { id: "red-brown", label: "Reddish or golden brown", description: "The tint is warm", chips: [{ name: "Warm brown", hex: "#6A3F27" }], effects: { value: 0.15, temperature: 0.6, contrast: -0.2 }, reason: "your natural hair has a warm tint" },
      { id: "light", label: "Light brown or lighter", chips: [{ name: "Light brown", hex: "#9A7350" }], effects: { value: 0.7, contrast: -0.6 }, reason: "your natural hair is light" },
      { id: "grey", label: "Mostly grey", chips: [{ name: "Silver", hex: "#B8B8BA" }], effects: { value: 0.4, temperature: -0.3, chroma: -0.3, contrast: -0.4 }, reason: "your hair is mostly grey" },
      unsure(),
    ],
  },
  {
    id: "eyes", kind: "feature", section: "Natural features",
    title: "What color are your eyes next to a window?",
    help: "Look at the iris, the colored ring around the pupil. Take out colored contact lenses first.",
    weights: { value: 0.4, temperature: 0.3, chroma: 0.4, contrast: 0.4 },
    options: [
      { id: "black-brown", label: "Almost black", description: "Hard to tell from the pupil", chips: [{ name: "Black brown", hex: "#241814" }], effects: { value: -0.6, chroma: 0.3, contrast: 0.6 }, reason: "your eyes are almost black" },
      { id: "dark-brown", label: "Dark brown", chips: [{ name: "Dark brown", hex: "#43291D" }], effects: { value: -0.2, contrast: 0.2 }, reason: "your eyes are dark brown" },
      { id: "golden-brown", label: "Golden brown", description: "Warm, like honey or tea", chips: [{ name: "Honey brown", hex: "#8A5426" }], effects: { value: 0.3, temperature: 0.6, chroma: 0.4 }, reason: "your eyes are golden brown" },
      { id: "soft-brown", label: "Soft greyish brown", description: "The edge of the iris looks blurred", chips: [{ name: "Grey brown", hex: "#6B5A50" }], effects: { value: 0.2, temperature: -0.3, chroma: -0.7, contrast: -0.5 }, reason: "your eyes are a soft greyish brown" },
      { id: "light", label: "Hazel, green or grey", chips: [{ name: "Hazel", hex: "#8C7A4B" }], effects: { value: 0.6, contrast: -0.2 }, reason: "your eyes are light" },
      unsure(),
    ],
  },
  {
    id: "contrast", kind: "feature", section: "Natural features",
    title: "How much contrast does your face have without makeup?",
    help: "Compare your skin with your brows and eyes. You can ignore your hair. A black and white photo makes the difference easier to see.",
    weights: { contrast: 1.4, chroma: 0.5 },
    options: [
      { id: "low", label: "Low", description: "Brows, eyes and skin are close in depth", chips: [{ name: "light grey", hex: "#A9A9AB" }, { name: "mid grey", hex: "#8A8A8D" }], effects: { contrast: -0.8, chroma: -0.6 }, reason: "your natural contrast is low" },
      { id: "medium", label: "Medium", description: "You can see a difference, but it is mild", chips: [{ name: "light grey", hex: "#BEBEC1" }, { name: "dark grey", hex: "#66666A" }], effects: { contrast: 0 }, reason: "your natural contrast is medium" },
      { id: "high", label: "High", description: "Brows and eyes stand out right away", chips: [{ name: "white", hex: "#F1F1F2" }, { name: "black", hex: "#1B1B1D" }], effects: { contrast: 0.9, chroma: 0.6 }, reason: "your natural contrast is high" },
      unsure(),
    ],
  },
  {
    id: "foundation", kind: "feature", section: "Natural features",
    title: "What does foundation usually do on your skin?",
    help: "Think of a shade with the right depth, an hour or two after you put it on.",
    weights: { temperature: 0.7 },
    options: [
      { id: "orange", label: "Turns orange", description: "Yellow or warm shades look like too much", effects: { temperature: -0.7 }, olive: 0.25, reason: "foundation often turns orange on you" },
      { id: "pink", label: "Looks pink", description: "Pink shades look like a mask", effects: { temperature: 0.6 }, olive: 0.25, reason: "foundation often looks too pink on you" },
      { id: "grey", label: "Looks grey", description: "Skin turns dull or ashy", effects: { temperature: 0.3 }, olive: 0.5, reason: "foundation often looks grey on you" },
      { id: "neutral", label: "Neutral shades usually match", effects: { temperature: 0 }, reason: "neutral shades usually match you" },
      unsure("I rarely wear it / not sure"),
    ],
  },
  {
    id: "olive", kind: "feature", section: "Natural features", weights: {},
    title: "Does your skin have a green or olive cast?",
    help: "Compare your cheek or neck with white paper in daylight. Olive skin can be warm, cool or neutral, so this answer does not change your temperature score.",
    options: [
      { id: "yes", label: "Yes, clearly", description: "Skin looks greenish or greyish yellow", effects: {}, olive: 1, reason: "your skin has an olive cast" },
      { id: "sometimes", label: "Sometimes", description: "Mostly on the neck or after poor sleep", effects: {}, olive: 0.5, reason: "you sometimes see an olive cast" },
      { id: "no", label: "No", description: "It looks peach, pink or golden", effects: {}, reason: "" },
      unsure(),
    ],
  },
  {
    id: "jewelry", kind: "feature", section: "Natural features", weak: true,
    title: "Which jewelry blends better with your skin?",
    help: "Many people suit both, so this answer counts very little.",
    weights: { temperature: 0.25 },
    options: [
      { id: "gold", label: "Yellow gold", chips: [{ name: "Gold", hex: "#D4A94E" }], effects: { temperature: 0.7 }, reason: "yellow gold blends better with your skin" },
      { id: "silver", label: "Silver or white gold", chips: [{ name: "Silver", hex: "#C3C6CB" }], effects: { temperature: -0.7 }, reason: "silver blends better with your skin" },
      unsure("They look the same / not sure"),
    ],
  },
  drape({
    id: "drape-white", title: "Ivory or optic white?", weights: { temperature: 1, chroma: 0.3 },
    a: { name: "Warm ivory", hex: "#F8EBD0", effects: { temperature: 0.9, chroma: -0.3 } },
    b: { name: "Optic white", hex: "#FDFEFF", effects: { temperature: -0.7, chroma: 0.7 } },
  }),
  drape({
    id: "drape-coral", title: "Coral or fuchsia?", weights: { temperature: 1.2 },
    a: { name: "Coral", hex: "#F4735E", effects: { temperature: 1 } },
    b: { name: "Fuchsia", hex: "#CC2F85", effects: { temperature: -1 } },
  }),
  drape({
    id: "drape-chroma-pink", title: "Dusty pink or bright pink?", weights: { chroma: 1.5 },
    a: { name: "Dusty pink", hex: "#BE8C94", effects: { chroma: -1 } },
    b: { name: "Bright pink", hex: "#F0487F", effects: { chroma: 1 } },
  }),
  drape({
    id: "drape-value-blue", title: "Light blue or dark blue?", weights: { value: 1.5 },
    a: { name: "Light blue", hex: "#BAD3E8", effects: { value: 1 } },
    b: { name: "Dark blue", hex: "#1F3157", effects: { value: -1 } },
  }),
  drape({
    id: "drape-peach", title: "Peach or rose pink?", weights: { temperature: 1.2 },
    a: { name: "Peach", hex: "#F9BB96", effects: { temperature: 1 } },
    b: { name: "Rose pink", hex: "#EDA6BC", effects: { temperature: -1 } },
  }),
  drape({
    id: "drape-chroma-teal", title: "Muted teal or bright teal?", weights: { chroma: 1.5 },
    a: { name: "Muted teal", hex: "#6F9593", effects: { chroma: -1 } },
    b: { name: "Bright teal", hex: "#00A8A5", effects: { chroma: 1 } },
  }),
  drape({
    id: "drape-camel", title: "Camel or grey?", weights: { temperature: 1.1 },
    a: { name: "Camel", hex: "#C1935E", effects: { temperature: 1 } },
    b: { name: "Grey", hex: "#97999F", effects: { temperature: -1 } },
  }),
  drape({
    id: "drape-value-rose", title: "Light rose or burgundy?", weights: { value: 1.5 },
    a: { name: "Light rose", hex: "#F1C9CC", effects: { value: 1 } },
    b: { name: "Burgundy", hex: "#5E1B2C", effects: { value: -1 } },
  }),
  drape({
    id: "drape-brick", title: "Brick red or berry?", weights: { temperature: 1.1 },
    a: { name: "Brick red", hex: "#A84A32", effects: { temperature: 1 } },
    b: { name: "Berry", hex: "#8E2C57", effects: { temperature: -1 } },
  }),
  drape({
    id: "drape-dark", title: "Soft brown or black?", weights: { chroma: 0.9, value: 0.5, temperature: 0.3, contrast: 0.6 },
    a: { name: "Soft brown", hex: "#7A5E4D", effects: { chroma: -0.8, value: 0.4, temperature: 0.4, contrast: -0.6 } },
    b: { name: "Black", hex: "#0B0B0D", effects: { chroma: 0.7, value: -0.6, temperature: -0.4, contrast: 0.8 } },
  }),
];

export const activeQuestions = (answers: Answers): Question[] =>
  QUESTIONS.filter((question) => !question.skip?.(answers));

export const isComplete = (answers: Answers): boolean =>
  activeQuestions(answers).every((q) => q.options.some((o) => o.id === answers[q.id]?.option));
