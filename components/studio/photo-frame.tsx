"use client";

import { useEffect, useRef } from "react";
import { DrapeShape } from "@/components/drape-shape";
import type { Swatch } from "@/data/season-types";
import { placement, type PhotoPoint, type View } from "@/lib/photo";

/** Internal drawing size. The arch and the drape overlay share this 4:5 box. */
export const FRAME = { width: 640, height: 800 };

export type Marker = PhotoPoint & { id: string; label: string; active: boolean; small?: boolean };

type Props = {
  id: string;
  source: HTMLCanvasElement;
  view: View;
  drape: Swatch | null;
  /** Neckline height as a fraction of the frame. */
  neckline: number;
  markers?: Marker[];
  label: string;
};

export function PhotoFrame({ id, source, view, drape, neckline, markers = [], label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const p = placement(source, FRAME, view);
    ctx.clearRect(0, 0, FRAME.width, FRAME.height);
    ctx.drawImage(source, p.left, p.top, p.w, p.h);
  }, [source, view]);

  const place = placement(source, FRAME, view);
  return (
    <div className="arch relative w-full bg-stage" role="img" aria-label={label}>
      <canvas ref={canvas} width={FRAME.width} height={FRAME.height} className="absolute inset-0 size-full" />
      {drape && (
        <svg viewBox="0 0 400 500" className="absolute inset-0 size-full" aria-hidden="true">
          <g transform={`translate(0 ${neckline * 500 - 70})`}><DrapeShape id={id} left={drape.hex} /><rect y="236" width="400" height="300" fill={drape.hex} /></g>
        </svg>
      )}
      {markers.map((m) => (
        <span key={m.id} aria-hidden="true"
          className={`absolute -translate-1/2 rounded-full ${m.small ? "size-3.5 border-2" : "size-7 border-3"} ${m.active ? "border-white outline-3 outline-berry" : "border-white outline-1 outline-black/60"}`}
          style={{ left: `${((place.left + m.u * place.w) / FRAME.width) * 100}%`, top: `${((place.top + m.v * place.h) / FRAME.height) * 100}%` }}>
          {m.label && <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 rounded-full bg-white px-2 text-xs font-semibold whitespace-nowrap text-ink">{m.label}</span>}
        </span>
      ))}
    </div>
  );
}
