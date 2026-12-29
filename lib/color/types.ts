export const AXES = ["temperature", "value", "chroma", "contrast"] as const;
export type Axis = (typeof AXES)[number];

/** Axes that take part in season distance. Contrast is reported but not a centroid axis. */
export const SEASON_AXES = ["temperature", "value", "chroma"] as const;
export type SeasonAxis = (typeof SEASON_AXES)[number];

/** Every axis runs from -1 to +1: cool→warm, deep→light, soft→bright, low→high contrast. */
export type Profile = Record<Axis, number>;
export type Centroid = Record<SeasonAxis, number>;

export type SeasonId =
  | "light-spring" | "warm-spring" | "bright-spring"
  | "light-summer" | "cool-summer" | "soft-summer"
  | "soft-autumn" | "warm-autumn" | "deep-autumn"
  | "deep-winter" | "cool-winter" | "bright-winter";

export type Strength = "clear" | "slight";
export type Answer = { option: string; strength?: Strength };
export type Answers = Record<string, Answer>;

/** Derived numbers only. A photo or its pixels must never be put in here. */
export type PhotoSignal = {
  temperature: number | null;
  contrast: number | null;
  whiteBalanced: boolean;
};

export const SCAN_WARNINGS = ["dark", "bright", "uneven", "tinted", "noWhite", "small", "features"] as const;
export type ScanWarning = (typeof SCAN_WARNINGS)[number];

/** All that is kept from a test photo: three average colors and which light checks failed. */
export type PhotoScan = {
  skin: string;
  brow: string | null;
  eye: string | null;
  whiteBalanced: boolean;
  warnings: ScanWarning[];
};

export type OliveFlag = "none" | "possible" | "likely";
export type ConfidenceLevel = "high" | "medium" | "redrape";

export type SeasonDistance = { id: SeasonId; distance: number };

export type Contribution = {
  questionId: string;
  axis: Axis;
  /** Signed push on the axis after weighting; the sign gives the direction. */
  amount: number;
  reason: string;
  drape: boolean;
  weak: boolean;
};

export type AnalysisResult = {
  profile: Profile;
  ranking: SeasonDistance[];
  primary: SeasonId;
  runnerUp: SeasonId;
  margin: number;
  consistency: number;
  confidence: ConfidenceLevel;
  olive: OliveFlag;
  /** Temperature sits near the middle, so warm/cool labels would overstate it. */
  neutral: boolean;
  contributions: Contribution[];
  unsureCount: number;
};
