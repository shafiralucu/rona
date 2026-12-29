import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PaletteArch } from "@/components/palette-arch";
import { SeasonCard } from "@/components/season-card";
import { AlternativesSection, Band, CarefulSection, HairMetalSection, MakeupSection, OutfitSection, PaletteSection, ShoppingSection } from "@/components/season/sections";
import { Meter } from "@/components/meter";
import { isSeasonId, SEASON_LIST, SEASONS } from "@/data/seasons";
import { SEASON_AXES } from "@/lib/color/types";
import { OG_IMAGE } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => SEASON_LIST.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isSeasonId(slug)) return {};
  const season = SEASONS[slug];
  const description = `${season.description} See 24 colors plus makeup, hair and jewelry for ${season.name}.`;
  return {
    title: `${season.name}: palette, makeup and hair color`,
    description,
    alternates: { canonical: `/seasons/${slug}` },
    openGraph: { type: "article", images: [OG_IMAGE], locale: "en_US", title: `${season.name}: ${season.tagline}`, description, url: `/seasons/${slug}` },
  };
}

export default async function SeasonPage({ params }: Props) {
  const { slug } = await params;
  if (!isSeasonId(slug)) notFound();
  const season = SEASONS[slug];
  return (
    <div>
      <div>
        <div className="shell grid items-center gap-10 pt-6 pb-14 lg:grid-cols-[1.3fr_1fr] lg:gap-16 lg:pb-20">
          <div>
            <Link href="/seasons" className="btn-quiet -ml-3">All seasons</Link>
            <h1 className="mt-4 text-5xl sm:text-7xl">{season.name}</h1>
            {season.alternateName && <p className="mt-2 text-muted">Also called {season.alternateName}</p>}
            <p className="mt-4 text-xl font-semibold text-berry">{season.tagline}</p>
            <p className="mt-5 max-w-xl text-lg">{season.description}</p>
            <p className="mt-4 max-w-xl text-muted">{season.explanation}</p>
            <p className="mt-5"><span className="chip">{season.axisDescription}</span></p>
          </div>
          <div className="mx-auto w-full max-w-sm rounded-[28px] border border-line bg-swatch-card p-8"><PaletteArch season={season} /></div>
        </div>
      </div>
      <Band id="palette" tone="white" title="24 best colors" intro="Tap a color to copy its HEX code."><PaletteSection season={season} /></Band>
      <Band id="basics" title="White, black and brown"><AlternativesSection season={season} /></Band>
      <Band id="axes" tone="soft" title="Where it sits" intro="Reference points from our own model. There is no official scale.">
        <div className="grid gap-8 md:grid-cols-3">{SEASON_AXES.map((axis) => <Meter key={axis} axis={axis} value={season.centroid[axis]} />)}</div>
      </Band>
      <Band id="makeup" tone="white" title="Makeup" intro="These are shade families. Use them to find a match in any brand."><MakeupSection season={season} /></Band>
      <Band id="hair" title="Hair and jewelry"><HairMetalSection season={season} /></Band>
      <Band id="careful" tone="white" title="Colors to be careful with" intro="These eight are harder to wear right next to your face."><CarefulSection season={season} /></Band>
      <Band id="outfits" tone="soft" title="Three outfits"><OutfitSection season={season} /></Band>
      <Band id="shopping" tone="white" title="Shopping checklist"><ShoppingSection season={season} /></Band>
      <Band id="neighbors" title="Closest seasons" intro="If you are between two seasons, compare with these.">
        <ul className="grid max-w-2xl grid-cols-2 gap-3 sm:gap-5">{season.neighbors.map((id) => <li key={id}><SeasonCard season={SEASONS[id]} /></li>)}</ul>
        <Link href="/analysis" className="btn-primary mt-10">Take the test</Link>
      </Band>
    </div>
  );
}
