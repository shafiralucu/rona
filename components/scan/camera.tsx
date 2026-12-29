"use client";

import { useEffect, useRef, useState } from "react";
import { brightness, captureFrame } from "@/lib/photo";

export type CameraProblem = "denied" | "missing" | "busy";
type Props = { onPhoto: (photo: HTMLCanvasElement) => void; onProblem: (problem: CameraProblem) => void; onClose: () => void };

/** Live camera. The stream is shown on this page only and stops as soon as this component is gone. */
export function Camera({ onPhoto, onProblem, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const report = useRef(onProblem);
  const [ready, setReady] = useState(false);
  const [light, setLight] = useState<"ok" | "dark" | "bright">("ok");

  useEffect(() => { report.current = onProblem; }, [onProblem]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let gone = false;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    navigator.mediaDevices
      .getUserMedia({ audio: false, video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 1280 } } })
      .then((next) => {
        stream = next;
        if (gone || !video.current) return stop();
        video.current.srcObject = next;
        // Safari on iPhone does not always start on autoplay alone.
        void video.current.play().catch(() => {});
      })
      .catch((e: unknown) => {
        if (gone) return;
        const name = e instanceof DOMException ? e.name : "";
        report.current(name === "NotAllowedError" ? "denied" : name === "NotFoundError" || name === "OverconstrainedError" ? "missing" : "busy");
      });
    return () => { gone = true; stop(); };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = setInterval(() => {
      if (!video.current?.videoWidth) return;
      const { mean, highlights } = brightness(video.current);
      setLight(highlights < 120 ? "dark" : mean > 215 ? "bright" : "ok");
    }, 700);
    return () => clearInterval(timer);
  }, [ready]);

  const hint = !ready ? "Allow the camera if your browser asks."
    : light === "dark" ? "Too dark. Move closer to a window."
    : light === "bright" ? "Too bright. Step out of direct sun."
    : "Face the window. Fit your face in the oval and keep your top in view.";

  return (
    <div className="mx-auto max-w-md">
      {/* Shrinks on short screens so the shutter button stays visible. */}
      <div className="arch relative mx-auto max-w-[max(13rem,calc((100svh-23rem)*0.8))] bg-stage">
        <video ref={video} autoPlay muted playsInline aria-label="Camera preview" className="absolute inset-0 size-full -scale-x-100 object-cover" onLoadedData={() => setReady(true)} onPlaying={() => setReady(true)} />
        <svg viewBox="0 0 400 500" className="absolute inset-0 size-full" fill="none" aria-hidden="true">
          {[["#000", 6, 0.35], ["#fff", 3, 1]].map(([stroke, width, opacity]) => (
            <g key={String(stroke)} stroke={String(stroke)} strokeWidth={width} opacity={opacity} strokeDasharray="10 8"><ellipse cx="200" cy="215" rx="88" ry="118" /><path d="M20 500c8-78 78-108 134-122M380 500c-8-78-78-108-134-122" /></g>
          ))}
        </svg>
      </div>
      <p role="status" className={`mt-4 rounded-2xl px-4 py-3 text-center font-semibold ${ready && light !== "ok" ? "bg-warning-bg text-warning" : "bg-white"}`}>{hint}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <button type="button" className="btn-primary" disabled={!ready} onClick={() => video.current && onPhoto(captureFrame(video.current))}>Take photo</button>
        <button type="button" className="btn-secondary" onClick={onClose}>Close camera</button>
      </div>
    </div>
  );
}
