import Link from "next/link";
import { BASE, PRODUCTS_CHECKED, type Product, type ProductShade } from "@/data/products";
import type { Season } from "@/data/season-types";
import { matchMakeup, type ColorMatch } from "@/lib/color/match-makeup";
import type { PhotoScan } from "@/lib/color/types";

const CHECKED = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(PRODUCTS_CHECKED));

function Shade({ shade, label, product }: { shade: ProductShade; label: string; product?: Product }) {
  return (
    <li className="flex items-center gap-4 rounded-[20px] border border-black/10 bg-swatch-card p-2 pr-4">
      <span className="size-16 shrink-0 rounded-[14px] border border-black/10" style={{ backgroundColor: shade.hex }} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-muted">{label}</span>
        <span className="block leading-snug font-semibold">{shade.name}</span>
        {product && <a href={product.url} target="_blank" rel="noreferrer" className="prose-link text-sm">{product.brand} {product.name}<span className="sr-only"> (opens the brand&apos;s site)</span></a>}
        <span className="block font-mono text-xs tracking-wide text-muted">{shade.hex}</span>
      </span>
    </li>
  );
}

function Picks({ matches, kind }: { matches: ColorMatch[]; kind: string }) {
  if (matches.length === 0) return <p className="mt-4 text-muted">None of the {kind} shades we checked is close enough to your palette. Use the shade families further down.</p>;
  return <ul className="mt-4 grid gap-3">{matches.map((m) => <Shade key={m.product.name + m.shade.name} shade={m.shade} product={m.product} label={`Close to ${m.near.name.toLowerCase()}`} />)}</ul>;
}

/** Real shades from Indonesian brands. Base needs a measured skin color, lips and blush need only the season. */
export function MakeupPicks({ season, scan }: { season: Season; scan: PhotoScan | null }) {
  const { base, lips, blush } = matchMakeup(season, scan);
  return (
    <div data-testid="makeup-picks">
      <div className="grid gap-10 lg:grid-cols-3">
        <section aria-labelledby="pick-base">
          <h3 id="pick-base" className="text-2xl">Base</h3>
          {base ? (
            <>
              <p className="mt-2 text-muted">{base.reason} Test all of these on your jaw. Cameras often get skin depth wrong by a step.</p>
              <ul className="mt-4 grid gap-3" data-testid="base-shades">
                <Shade shade={base.start} product={BASE} label="Try first" />
                {base.lighter && <Shade shade={base.lighter} label="If the first one looks too dark" />}
                {base.darker && <Shade shade={base.darker} label="If the first one looks too light" />}
              </ul>
            </>
          ) : <p className="mt-2 text-muted">A base shade needs your measured skin color. <Link href="/analysis" className="prose-link">Take a photo</Link> to get one.</p>}
        </section>
        <section aria-labelledby="pick-lips">
          <h3 id="pick-lips" className="text-2xl">Lipstick</h3>
          <p className="mt-2 text-muted">The closest shades to your {season.name} lip colors.</p>
          <Picks matches={lips} kind="lipstick" />
        </section>
        <section aria-labelledby="pick-blush">
          <h3 id="pick-blush" className="text-2xl">Blush</h3>
          <p className="mt-2 text-muted">The closest shades to your {season.name} blush colors.</p>
          <Picks matches={blush} kind="blush" />
        </section>
      </div>
      <p className="mt-8 max-w-3xl text-sm text-muted">
        Shade names and colors come from the Make Over and Somethinc websites, checked on {CHECKED}. Colors on a screen are approximate. Rona is not affiliated with these brands. <Link href="/guide#disclaimer" className="prose-link">Read the disclaimer</Link>
      </p>
    </div>
  );
}
