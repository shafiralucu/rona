import type { Season } from "@/data/season-types";
import { MAKEUP_CATEGORIES, MAKEUP_LABEL } from "@/data/season-types";
import { SwatchGrid, SwatchRow } from "@/components/swatch";

export function PaletteSection({ season }: { season: Season }) {
  const groups = [
    ["Neutrals", "For trousers, blazers, bags and everyday hijabs.", season.palette.neutrals],
    ["Main colors", "The safest choices for tops, hijabs and anything near your face.", season.palette.main],
    ["Accents", "For lipstick, scarves, earrings and other small pieces.", season.palette.accents],
  ] as const;
  return (
    <div className="grid gap-12">
      {groups.map(([title, note, swatches]) => (
        <section key={title} aria-label={title}>
          <h3 className="text-2xl">{title}</h3>
          <p className="mt-1 mb-4 text-muted">{note}</p>
          <SwatchGrid swatches={swatches} />
        </section>
      ))}
    </div>
  );
}

export function AlternativesSection({ season }: { season: Season }) {
  const items = [
    ["Best white", season.alternatives.white],
    ["Best black", season.alternatives.black],
    ["Best brown", season.alternatives.brown],
  ] as const;
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {items.map(([label, swatch]) => (
        <div key={label}><h3 className="mb-2 font-sans text-base font-semibold tracking-normal">{label}</h3><SwatchRow swatches={[swatch]} /></div>
      ))}
    </div>
  );
}

export function CarefulSection({ season }: { season: Season }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr] lg:gap-14">
      <SwatchGrid swatches={season.careful} dense />
      <div>
        <h3 className="text-2xl">How to wear them anyway</h3>
        <ul className="mt-4 grid gap-3">
          {season.wearCareful.map((tip) => <li key={tip} className="border-l-2 border-blush-300 pl-4">{tip}</li>)}
        </ul>
      </div>
    </div>
  );
}

export function MakeupSection({ season }: { season: Season }) {
  return (
    <div className="grid gap-x-10 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
      {MAKEUP_CATEGORIES.map((category) => (
        <section key={category} aria-label={MAKEUP_LABEL[category]}>
          <h3 className="text-2xl">{MAKEUP_LABEL[category]}</h3>
          <p className="mt-2 mb-4 text-muted">{season.makeup[category].note}</p>
          <SwatchRow swatches={season.makeup[category].shades} />
        </section>
      ))}
    </div>
  );
}

export function HairMetalSection({ season }: { season: Season }) {
  return (
    <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
      <section aria-label="Hair">
        <h3 className="text-2xl">Hair color</h3>
        <p className="mt-2 text-muted">{season.hair.note}</p>
        <div className="mt-5 grid gap-6 sm:grid-cols-2">
          <div><h4 className="mb-2 font-semibold">Good directions</h4><SwatchRow swatches={season.hair.best} /></div>
          <div><h4 className="mb-2 font-semibold">Better avoided</h4><SwatchRow swatches={season.hair.avoid} /></div>
        </div>
      </section>
      <section aria-label="Jewelry">
        <h3 className="text-2xl">Jewelry</h3>
        <p className="mt-2 text-muted">{season.metals.note}</p>
        <div className="mt-5 max-w-sm"><SwatchRow swatches={season.metals.best} /></div>
        <p className="mt-4">{season.metals.careful}</p>
      </section>
    </div>
  );
}

export function OutfitSection({ season }: { season: Season }) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {season.outfits.map((outfit) => (
        <article key={outfit.name} className="card overflow-hidden bg-swatch-card">
          <div className="flex h-44" aria-hidden="true">
            {outfit.colors.map((c, i) => <span key={c.hex} className={i === 0 ? "flex-[3]" : i === 1 ? "flex-[2]" : "flex-1"} style={{ backgroundColor: c.hex }} />)}
          </div>
          <div className="border-t border-line p-5">
            <h3 className="text-xl">{outfit.name}</h3>
            <p className="mt-2 text-muted">{outfit.note}</p>
            <ul className="mt-4 grid gap-1 text-sm">
              {outfit.colors.map((c) => <li key={c.hex} className="flex justify-between gap-3"><span className="font-semibold">{c.name}</span><span className="font-mono text-xs leading-5 text-muted">{c.hex}</span></li>)}
            </ul>
          </div>
        </article>
      ))}
    </div>
  );
}

export function ShoppingSection({ season }: { season: Season }) {
  return (
    <ul className="grid max-w-3xl gap-1">
      {season.shopping.map((item) => (
        <li key={item}>
          <label className="flex min-h-12 items-center gap-4 border-b border-line py-2">
            <input type="checkbox" className="size-6 shrink-0 accent-berry" /> <span>{item}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

/** Page band that alternates surfaces so pink stays occasional. */
export function Band({ id, title, tone = "bg", children, intro }: {
  id: string; title: string; tone?: "bg" | "white" | "soft"; intro?: string; children: React.ReactNode;
}) {
  const surface = { bg: "bg-bg", white: "bg-white border-y border-line", soft: "bg-bg-soft border-y border-line" }[tone];
  return (
    <section className={surface} aria-labelledby={id}>
      <div className="shell py-14 lg:py-20">
        <h2 id={id} className="max-w-3xl text-3xl sm:text-[2.6rem]">{title}</h2>
        {intro && <p className="mt-3 max-w-2xl text-lg text-muted">{intro}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}
