import type { Season } from "@/data/season-types";

/** The season's main colors as fabric strips, with its accents along the hem. All true palette colors. */
export function PaletteArch({ season, className = "" }: { season: Season; className?: string }) {
  return (
    <span className={`arch flex w-full flex-col border border-black/10 ${className}`} aria-hidden="true">
      <span className="flex flex-[4]">{season.palette.main.map((s) => <span key={s.hex} className="flex-1" style={{ backgroundColor: s.hex }} />)}</span>
      <span className="flex flex-1">{season.palette.accents.map((s) => <span key={s.hex} className="flex-1" style={{ backgroundColor: s.hex }} />)}</span>
    </span>
  );
}
