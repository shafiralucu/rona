"use client";

import type { Swatch } from "@/data/season-types";
import { toast } from "./toaster";

async function copy(hex: string) {
  try {
    await navigator.clipboard.writeText(hex);
    toast(`HEX copied: ${hex}`);
  } catch {
    toast(`Your browser blocked copying. The code is ${hex}`);
  }
}

/** Always on white, never on pink, so the surround does not shift how the color reads. */
export function SwatchButton({ swatch }: { swatch: Swatch }) {
  return (
    <button type="button" onClick={() => copy(swatch.hex)} aria-label={`Copy HEX ${swatch.name}, ${swatch.hex}`}
      className="group flex h-full w-full flex-col rounded-[20px] border border-black/10 bg-swatch-card p-2 text-left transition duration-200 hover:-translate-y-1 hover:shadow-lift">
      <span className="block h-20 w-full rounded-[14px] border border-black/10" style={{ backgroundColor: swatch.hex }} />
      <span className="mt-2 px-1 text-sm leading-snug font-semibold">{swatch.name}</span>
      <span className="mt-auto px-1 pt-0.5 pb-1 font-mono text-xs tracking-wider text-muted">{swatch.hex}</span>
    </button>
  );
}

export function SwatchGrid({ swatches, dense = false }: { swatches: Swatch[]; dense?: boolean }) {
  // Group sizes are 6, 8 and 10; pick columns that leave no orphan row.
  const columns = swatches.length === 6 ? "sm:grid-cols-3 lg:grid-cols-6" : swatches.length === 10 ? "sm:grid-cols-5" : `sm:grid-cols-4 ${dense ? "" : "lg:grid-cols-8"}`;
  return (
    <ul className={`grid grid-cols-2 gap-3 ${columns}`}>
      {swatches.map((s) => <li key={s.hex + s.name}><SwatchButton swatch={s} /></li>)}
    </ul>
  );
}

/** Compact row for makeup, hair and metals. */
export function SwatchRow({ swatches }: { swatches: Swatch[] }) {
  return (
    <ul className="grid gap-1.5">
      {swatches.map((s) => (
        <li key={s.hex + s.name}>
          <button type="button" onClick={() => copy(s.hex)} aria-label={`Copy HEX ${s.name}, ${s.hex}`}
            className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-black/10 bg-swatch-card py-1.5 pr-3 pl-1.5 text-left hover:shadow-card">
            <span className="size-10 shrink-0 rounded-xl border border-black/10" style={{ backgroundColor: s.hex }} />
            <span className="min-w-0 flex-1 text-sm leading-tight font-semibold">{s.name}</span>
            <span className="font-mono text-xs tracking-wide text-muted">{s.hex}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
