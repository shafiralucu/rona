"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Meter } from "@/components/meter";
import { PaletteArch } from "@/components/palette-arch";
import { AlternativesSection, Band, CarefulSection, HairMetalSection, MakeupSection, OutfitSection, PaletteSection, ShoppingSection } from "@/components/season/sections";
import { toast } from "@/components/toaster";
import { DISCLAIMER_SHORT } from "@/data/disclaimer";
import { SEASONS } from "@/data/seasons";
import { CONFIDENCE_LABEL } from "@/lib/color/confidence";
import { explainAxes, explainRunnerUp } from "@/lib/color/explain";
import { explainScan } from "@/lib/color/explain-scan";
import { resolveResult } from "@/lib/result";
import { ScanColors, WARNING_TEXT } from "@/components/scan/scan-notes";
import { AXES, type AnalysisResult, type ConfidenceLevel, type OliveFlag, type PhotoScan } from "@/lib/color/types";
import { downloadCanvas, drawPaletteCard, drawShareCard } from "@/lib/share/cards";
import { BASE_PATH } from "@/lib/site";
import { decodeShare, encodeShare } from "@/lib/share/url";
import { quizStore, resultStore, useHydrated } from "@/lib/storage";
import { MakeupPicks } from "./makeup-picks";
import { PaletteCompare } from "./palette-compare";

const subscribeHash = (cb: () => void) => { window.addEventListener("hashchange", cb); return () => window.removeEventListener("hashchange", cb); };

const CONFIDENCE_NOTE: Record<ConfidenceLevel, string> = {
  high: "Your answers agree with each other and no other season is close.",
  medium: "The direction is fairly clear, but try the runner-up too.",
  redrape: "Your answers pull in different directions, or the top two seasons are nearly tied. Compare both before you buy anything.",
};
const SCAN_CONFIDENCE_NOTE: Record<ConfidenceLevel, string> = {
  high: "",
  medium: "This comes from one photo, so Medium is the highest level it can get.",
  redrape: "The light in this photo was not good enough, or the top two seasons are nearly tied.",
};
const OLIVE_NOTE: Record<Exclude<OliveFlag, "none">, string> = {
  likely: "Your answers point to olive skin. This does not change your season, but it affects foundation. Look for olive or neutral shades and test them on your jaw.",
  possible: "Your skin may be olive. If foundation often looks orange, pink or grey, try an olive or neutral shade.",
};

export function ResultView() {
  const hydrated = useHydrated();
  const saved = resultStore.useValue();
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const shared = useMemo(() => decodeShare(hash), [hash]);
  const own = useMemo(() => resolveResult(saved), [saved]);

  if (!hydrated) return <div className="shell min-h-[80svh] py-16" aria-busy="true"><p className="text-muted">Loading your result...</p></div>;
  if (!shared && !own) return <EmptyResult broken={hash.length > 1} />;
  return <Result own={shared ? null : own} data={shared ?? (own as AnalysisResult)} usedPhoto={!shared && !saved?.scan && saved?.photo != null} scan={shared ? null : (saved?.scan ?? null)} />;
}

function EmptyResult({ broken }: { broken: boolean }) {
  return (
    <div className="shell flex min-h-[70svh] flex-col items-start justify-center py-16">
      <h1 className="text-5xl">{broken ? "This result link does not work" : "No result yet"}</h1>
      <p className="mt-4 max-w-lg text-lg text-muted">
        {broken ? "It may have been cut off when it was copied. Ask for a new link, or take the test yourself." : "Results are saved on the device where you took the test. You need one photo in daylight."}
      </p>
      <Link href="/analysis" className="btn-primary mt-8">Start the test</Link>
    </div>
  );
}

type ResultData = Pick<AnalysisResult, "primary" | "runnerUp" | "margin" | "profile">;

function Result({ own, data, usedPhoto, scan }: { own: AnalysisResult | null; data: ResultData; usedPhoto: boolean; scan: PhotoScan | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const season = SEASONS[data.primary];
  const runner = SEASONS[data.runnerUp];
  const accent = season.accent.hex;

  const download = async (kind: "story" | "palette") => {
    setBusy(true);
    try {
      const card = kind === "story" ? await drawShareCard(season, data.profile) : await drawPaletteCard(season);
      await downloadCanvas(card, `rona-${season.slug}-${kind}.png`);
      toast("Image downloaded");
    } catch {
      toast("The image could not be created. Try again or use another browser.");
    } finally {
      setBusy(false);
    }
  };
  const copyLink = async () => {
    const url = `${window.location.origin}${BASE_PATH}/result${encodeShare(data.primary, data.profile)}`;
    try { await navigator.clipboard.writeText(url); toast("Result link copied"); }
    catch { toast("Your browser blocked copying the link"); }
  };
  const retake = () => {
    if (!own || scan) return router.push("/analysis");
    quizStore.clear();
    router.push("/analysis/questions");
  };

  return (
    <div>
      <div>
        <div className="shell grid items-center gap-10 pt-8 pb-14 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:pt-14 lg:pb-20">
          <div className="animate-rise">
            {!own && <p className="mb-6 rounded-2xl border border-line bg-white px-4 py-3">Someone shared this result with you. <Link className="prose-link" href="/analysis">Take the test yourself</Link></p>}
            <p className="text-lg text-muted">{own ? "Your season" : "Their season"}</p>
            <h1 className="mt-1 text-[3.4rem] sm:text-8xl" data-testid="primary-season">{season.name}</h1>
            <p className="mt-3 text-xl font-semibold text-berry">{season.tagline}</p>
            <ul className="mt-6 flex h-16 overflow-hidden rounded-2xl border border-black/10 sm:h-20" aria-label="Main colors of this season">
              {season.palette.main.map((s) => <li key={s.hex} className="flex-1" style={{ backgroundColor: s.hex }}><span className="sr-only">{s.name} {s.hex}</span></li>)}
            </ul>
            <p className="mt-5 max-w-xl text-lg">{season.description}</p>
            <dl className="mt-6 grid max-w-xl gap-4 border-t border-line pt-5 sm:grid-cols-2">
              <div><dt className="text-sm text-muted">Runner-up</dt><dd className="text-lg font-semibold" data-testid="runner-up"><Link className="prose-link" href={`/seasons/${runner.slug}`}>{runner.name}</Link></dd></div>
              {own && <div><dt className="text-sm text-muted">Confidence</dt><dd className="text-lg font-semibold" data-testid="confidence">{CONFIDENCE_LABEL[own.confidence]}</dd></div>}
            </dl>
            {own && <p className="mt-2 max-w-xl text-muted">{(scan ? SCAN_CONFIDENCE_NOTE : CONFIDENCE_NOTE)[own.confidence]}</p>}
            <p className="mt-4 max-w-xl text-sm text-muted">{DISCLAIMER_SHORT} <Link href="/guide#disclaimer" className="prose-link">Read the disclaimer</Link></p>
          </div>
          <div className="mx-auto w-full max-w-[19rem] rounded-[28px] border-4 bg-swatch-card p-7 lg:max-w-sm" style={{ borderColor: accent }}><PaletteArch season={season} /></div>
        </div>
      </div>

      {own?.confidence === "redrape" && (
        <div className="border-y border-line bg-warning-bg">
          <div className="shell flex flex-wrap items-center justify-between gap-5 py-6">
            <p className="max-w-2xl"><strong className="block text-warning">Compare two palettes first</strong>Try the {season.name} and {runner.name} palettes on your face and keep the one that makes your skin look clearer.</p>
            <span className="flex flex-wrap gap-3">{scan && scan.warnings.length > 0 && <Link href="/analysis" className="btn-secondary">Take a better photo</Link>}<Link href="/analysis/photo" className="btn-primary">Compare the two palettes</Link></span>
          </div>
        </div>
      )}

      <Band id="palette" tone="white" title="Your 24 best colors" intro="Tap a color to copy its HEX code."><PaletteSection season={season} /></Band>

      <Band id="shades" title="Makeup shades to try" intro={`Real shades from Indonesian brands, picked from ${scan ? "the colors in your photo" : `the ${season.name} palette`}.`}><MakeupPicks season={season} scan={scan} /></Band>

      <Band id="save" tone="soft" title="Save and share" intro="Your result is saved on this device. A shared link contains only the season and four scores.">
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn-primary" disabled={busy} onClick={() => download("story")}>Download Story card</button>
          <button type="button" className="btn-secondary" disabled={busy} onClick={() => download("palette")}>Download palette card</button>
          <button type="button" className="btn-secondary" onClick={copyLink}>Copy result link</button>
          <button type="button" className="btn-quiet" onClick={retake}>{!own ? "Take the test" : scan ? "Use another photo" : "Retake the test"}</button>
        </div>
      </Band>

      <Band id="why" title={own ? "Why you got this result" : "Scores"}>
        <div className="grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-16">
          <div className="card grid gap-7 self-start bg-white p-6">{AXES.map((axis) => <Meter key={axis} axis={axis} value={data.profile[axis]} fill={accent} />)}</div>
          <div className="grid gap-6 self-start" data-testid="explanation">
            {scan && (
              <div>
                <h3 className="text-2xl">What we measured in your photo</h3>
                <div className="mt-3"><ScanColors scan={scan} /></div>
                {scan.warnings.length > 0 && <ul className="mt-3 grid list-disc gap-1 pl-5 text-warning">{scan.warnings.map((w) => <li key={w}>{WARNING_TEXT[w]}</li>)}</ul>}
              </div>
            )}
            {own && (scan ? explainScan(scan, own) : explainAxes(own)).map((e) => <div key={e.axis}><h3 className="text-2xl">{e.title}</h3><p className="mt-1.5">{e.body}</p></div>)}
            <div className="border-t border-line pt-6"><h3 className="text-2xl">Why {runner.name} is the runner-up</h3><p className="mt-1.5">{explainRunnerUp(data)}</p></div>
            {own?.neutral && <div><h3 className="text-2xl">Your undertone is close to neutral</h3><p className="mt-1.5">Your temperature score is near the middle, so depth and clarity matter more for you than warm or cool.</p></div>}
            {own && own.olive !== "none" && <div data-testid="olive"><h3 className="text-2xl">Olive skin</h3><p className="mt-1.5">{scan ? "Your measured skin has little red in it, which is common in olive skin. A camera can read olive as warm, so try a few cool colors too. For foundation, start with olive or neutral shades." : OLIVE_NOTE[own.olive]}</p></div>}
            {usedPhoto && <p className="text-muted">Color samples from your photo were included with a small weight.</p>}
            {own && !scan && <p className="text-muted">Want to change something? <Link href="/analysis/questions" className="prose-link">Edit your answers</Link></p>}
            {scan && <p className="text-muted">Want a second opinion? <Link href="/analysis/questions" className="prose-link">Compare colors by eye</Link>. Finishing that test replaces this result.</p>}
          </div>
        </div>
      </Band>

      <Band id="basics" tone="white" title="White, black and brown"><AlternativesSection season={season} /></Band>
      <Band id="compare" title={`${season.name} and ${runner.name} compared`} intro="Look at both in daylight. Colors that are similar in both palettes are usually safe for you.">
        <PaletteCompare primary={season.id} runnerUp={runner.id} />
        <Link href="/analysis/photo" className="btn-secondary mt-6">Try both in the photo studio</Link>
      </Band>
      <Band id="makeup" tone="white" title="Makeup colors for any brand" intro="These are shade families. Use them to find a match in any brand."><MakeupSection season={season} /></Band>
      <Band id="hair" title="Hair and jewelry"><HairMetalSection season={season} /></Band>
      <Band id="careful" tone="white" title="Colors to be careful with" intro="These eight are harder to wear right next to your face."><CarefulSection season={season} /></Band>
      <Band id="outfits" tone="soft" title="Three outfits"><OutfitSection season={season} /></Band>
      <Band id="shopping" tone="white" title="Shopping checklist"><ShoppingSection season={season} /></Band>
    </div>
  );
}
