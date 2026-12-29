import { SEASONS } from "@/data/seasons";
import type { SeasonId } from "@/lib/color/types";

/** Neutral stage, no pink: the user is judging color here. */
export function PaletteCompare({ primary, runnerUp }: { primary: SeasonId; runnerUp: SeasonId }) {
  return (
    <div className="grid grid-cols-2 gap-3 rounded-card bg-stage p-3 sm:gap-6 sm:p-6">
      {[primary, runnerUp].map((id, column) => {
        const season = SEASONS[id];
        return (
          <section key={id} aria-label={season.name}>
            <h3 className="text-xl sm:text-3xl">{season.name}</h3>
            <p className="mb-3 text-sm text-muted">{column === 0 ? "Your season" : "Runner-up"}</p>
            <ul className="overflow-hidden rounded-[20px] border border-black/10 bg-white">
              {season.palette.main.map((s) => (
                <li key={s.hex} className="sm:flex sm:items-center">
                  <span className="block h-14 sm:w-1/2" style={{ backgroundColor: s.hex }} />
                  <span className="block px-3 py-2 text-sm leading-tight sm:w-1/2"><span className="font-semibold">{s.name}</span> <span className="block font-mono text-xs text-muted">{s.hex}</span></span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
