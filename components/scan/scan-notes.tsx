import type { PhotoScan, ScanWarning } from "@/lib/color/types";

export const WARNING_TEXT: Record<ScanWarning, string> = {
  dark: "The photo is dark. Move closer to a window.",
  bright: "Part of your face is overexposed. Step out of direct sun.",
  uneven: "One side of your face is darker than the other. Turn to face the light.",
  tinted: "The light has a strong color. Turn off lamps and use daylight.",
  noWhite: "There is no white or grey top to measure the light with, so warm or cool is less certain.",
  small: "Your face is small in the photo. Move closer to the camera.",
  features: "We could not read your brows or eyes. Move your hair or glasses away and keep your eyes open.",
};

/** Measured colors on white, each with its name and HEX. */
export function ScanColors({ scan, top }: { scan: PhotoScan; top?: string | null }) {
  const colors: Array<[string, string | null | undefined]> = [["Skin", scan.skin], ["Brows", scan.brow], ["Eyes", scan.eye], ["Top", top]];
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="scan-colors">
      {colors.map(([name, hex]) => hex !== undefined && (
        <li key={name} className="rounded-2xl border border-black/10 bg-swatch-card p-2">
          <span className={`block h-14 rounded-xl ${hex ? "border border-black/10" : "border-2 border-dashed border-black/25"}`} style={hex ? { backgroundColor: hex } : undefined} />
          <span className="mt-1.5 block text-sm font-semibold">{name}</span><span className="block font-mono text-xs text-muted">{hex ?? "not read"}</span>
        </li>
      ))}
    </ul>
  );
}
