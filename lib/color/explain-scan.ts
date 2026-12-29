import { hexToLab, labHue } from "./convert";
import { axisReading, AXIS_COPY, type AxisExplanation } from "./explain";
import type { AnalysisResult, PhotoScan } from "./types";

/** One paragraph per axis, from the colors measured in the photo. */
export function explainScan(scan: PhotoScan, result: AnalysisResult): AxisExplanation[] {
  const { profile } = result;
  const skin = hexToLab(scan.skin);
  const hue = labHue(skin);
  const dark = [scan.brow, scan.eye].filter((c) => c !== null);
  const tone = axisReading("temperature", profile.temperature) === AXIS_COPY.temperature.midWord ? "sits between golden and pink" : hue > 58 ? "leans yellow and golden" : "leans pink and red";
  const gap = dark.length > 0 ? Math.round(skin.L - dark.reduce((sum, c) => sum + hexToLab(c).L, 0) / dark.length) : null;
  const features = scan.brow && scan.eye ? "brows and eyes" : scan.brow ? "brows" : "eyes";
  const body = {
    temperature: `Your measured skin color ${tone}. ${scan.whiteBalanced ? "We corrected the light using your top first." : "The light was not corrected, so we moved this score toward the middle."}`,
    value: `Your skin measures ${Math.round(skin.L)} on a lightness scale from 0 (black) to 100 (white).${dark.length > 0 ? ` Your ${features} count a little too.` : ""}`,
    chroma: gap === null ? "We could not read your brows or eyes, so this uses skin color only." : `This comes from how strong your skin color is and how sharply your ${features} stand out from it.`,
    contrast: gap === null ? "We could not read your brows or eyes, so this score stays in the middle." : `Your ${features} are ${gap} points darker than your skin.`,
  };
  return (["temperature", "value", "chroma", "contrast"] as const).map((axis) => ({ axis, title: `${AXIS_COPY[axis].name}: ${axisReading(axis, profile[axis])}`, body: body[axis] }));
}
