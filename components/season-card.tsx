import Link from "next/link";
import type { Season } from "@/data/season-types";
import { PaletteArch } from "./palette-arch";

export function SeasonCard({ season }: { season: Season }) {
  return (
    <Link href={`/seasons/${season.slug}`} className="card group flex h-full flex-col p-3 transition duration-200 hover:-translate-y-1 hover:shadow-lift sm:p-4">
      <span className="block bg-swatch-card px-3 pt-2 sm:px-6 sm:pt-4"><PaletteArch season={season} /></span>
      <span className="mt-4 block font-display text-xl leading-tight font-medium sm:text-2xl">{season.name}</span>
      <span className="mt-1.5 mb-1 block text-sm leading-snug text-muted">{season.tagline}</span>
    </Link>
  );
}
