"use client";

import { useState } from "react";
import { DrapeShape } from "./drape-shape";

const PAIRS = [
  { id: "temperature", label: "Temperature", a: ["Coral", "#F4735E", "warm"], b: ["Fuchsia", "#CC2F85", "cool"] },
  { id: "depth", label: "Depth", a: ["Light blue", "#BAD3E8", "light"], b: ["Dark blue", "#1F3157", "deep"] },
  { id: "clarity", label: "Clarity", a: ["Muted teal", "#6F9593", "soft"], b: ["Bright teal", "#00A8A5", "bright"] },
] as const;

export function HeroDrape() {
  const [active, setActive] = useState(0);
  const pair = PAIRS[active] ?? PAIRS[0];
  return (
    <figure className="mx-auto w-full max-w-[26rem]">
      <div className="arch border-8 border-swatch-card bg-stage shadow-card">
        <svg viewBox="0 0 400 500" className="block size-full" role="img"
          aria-label={`Draping illustration: ${pair.a[0]} on the left and ${pair.b[0]} on the right, under the same face`}>
          <path d="M200 74c-68 0-104 46-104 112 0 60 6 118-14 170h236c-20-52-14-110-14-170 0-66-36-112-104-112z" fill="#2A1F1B" />
          <path d="M160 268h80v66c0 34-18 60-40 60s-40-26-40-60z" fill="#AD7950" />
          <path d="M0 400c50-24 112-30 158-62 10 34 74 34 84 0 46 32 108 38 158 62v100H0z" fill="#BF8963" />
          <path d="M132 178c0-52 28-80 68-80s68 28 68 80c0 66-32 118-68 118s-68-52-68-118z" fill="#BF8963" />
          <path d="M128 196c4-54 36-78 88-92 24 16 48 40 56 92 14-74-18-112-72-112s-86 38-72 112z" fill="#2A1F1B" />
          <g fill="none" stroke="#2A1F1B" strokeLinecap="round" strokeWidth="4">
            <path d="M156 176c8-6 20-6 27-1M217 175c8-5 19-5 27 1" />
            <path d="M158 198c7 6 17 6 24 0M218 198c7 6 17 6 24 0" strokeWidth="3" />
          </g>
          <path d="M198 206c-3 12-6 18-3 23 3 2 7 2 10 0" fill="none" stroke="#8F5F3C" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M180 252c8-6 14-7 20-3 6-4 12-3 20 3-6 9-13 12-20 12s-14-3-20-12z" fill="#9A4F45" />
          <g transform="translate(0 306) scale(1 .82)"><DrapeShape id="hero" left={pair.a[1]} right={pair.b[1]} /></g>
        </svg>
      </div>
      <figcaption className="mt-4">
        <div className="grid grid-cols-2 gap-4 text-center text-sm">
          {[pair.a, pair.b].map(([name, hex, side]) => (
            <p key={hex}><strong className="block text-base">{name}</strong><span className="text-muted">{side} <span className="font-mono text-xs">{hex}</span></span></p>
          ))}
        </div>
        <div role="group" aria-label="Change the color comparison" className="mt-4 flex flex-wrap justify-center gap-2">
          {PAIRS.map((p, i) => (
            <button key={p.id} type="button" className="filter-chip" aria-pressed={i === active} onClick={() => setActive(i)}>{p.label}</button>
          ))}
        </div>
      </figcaption>
    </figure>
  );
}
