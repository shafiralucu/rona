"use client";

import { useState } from "react";
import { SEASON_LIST } from "@/data/seasons";
import type { SeasonAxis } from "@/lib/color/types";
import { SeasonCard } from "@/components/season-card";

type Filter = -1 | 0 | 1;
const GROUPS: Array<{ axis: SeasonAxis; label: string; low: string; high: string }> = [
  { axis: "temperature", label: "Temperature", low: "Cool", high: "Warm" },
  { axis: "value", label: "Depth", low: "Deep", high: "Light" },
  { axis: "chroma", label: "Clarity", low: "Soft", high: "Bright" },
];
/** Seasons near the middle of an axis belong to neither side of it. */
const EDGE = 0.2;

export function SeasonExplorer() {
  const [filters, setFilters] = useState<Record<SeasonAxis, Filter>>({ temperature: 0, value: 0, chroma: 0 });
  const shown = SEASON_LIST.filter((s) => GROUPS.every(({ axis }) => filters[axis] === 0 || s.centroid[axis] * filters[axis] >= EDGE));
  const active = Object.values(filters).some((v) => v !== 0);
  const reset = () => setFilters({ temperature: 0, value: 0, chroma: 0 });

  return (
    <>
      <div className="grid gap-5 rounded-card border border-line bg-white p-5 md:grid-cols-3">
        {GROUPS.map(({ axis, label, low, high }) => (
          <fieldset key={axis}>
            <legend className="mb-2 text-sm font-semibold">{label}</legend>
            <div className="flex gap-2">
              {([[high, 1], [low, -1]] as const).map(([name, value]) => (
                <button key={name} type="button" className="filter-chip flex-1" aria-pressed={filters[axis] === value}
                  onClick={() => setFilters((f) => ({ ...f, [axis]: f[axis] === value ? 0 : value }))}>{name}</button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="mt-6 flex min-h-11 items-center justify-between gap-4">
        <p role="status" className="font-semibold">{shown.length} {shown.length === 1 ? "season" : "seasons"}</p>
        {active && <button type="button" className="btn-quiet" onClick={reset}>Clear filters</button>}
      </div>
      {shown.length > 0 ? (
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4" data-testid="season-list">
          {shown.map((s) => <li key={s.id}><SeasonCard season={s} /></li>)}
        </ul>
      ) : (
        <div className="mt-3 rounded-card border border-line bg-white p-8 text-center">
          <p className="font-display text-2xl">No season matches these filters</p>
          <p className="mx-auto mt-2 max-w-md text-muted">Some combinations, such as warm, soft and light, do not exist in the 12-season system. Remove one filter.</p>
          <button type="button" className="btn-secondary mt-5" onClick={reset}>Clear filters</button>
        </div>
      )}
    </>
  );
}
