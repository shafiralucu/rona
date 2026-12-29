import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig from "@/next.config";
import { contentSecurityPolicy } from "@/lib/csp";
import { decodeShare, encodeShare } from "@/lib/share/url";
import { analyze } from "@/lib/color/score";
import { cleanAnswers, cleanScan } from "@/lib/storage";
import { PERSONAS } from "./personas";

const read = (dir: string): Array<[string, string]> =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /\.tsx?$/.test(f.name))
    .map((f) => { const path = join(f.parentPath, f.name); return [path, readFileSync(path, "utf8")]; });

const NETWORK = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|RTCPeerConnection|["']use server["']|<form\b|new Image\b/;
const SERIALIZE = /toDataURL|toBlob|FileReader|createObjectURL|localStorage|sessionStorage|indexedDB|caches\b|console\./;

describe("photo privacy guarantees", () => {
  it("has no network primitive anywhere in app code", () => {
    for (const [path, source] of [...read("app"), ...read("components"), ...read("lib"), ...read("data")])
      expect(NETWORK.test(source), path).toBe(false);
  });
  it("never serializes, stores or logs pixels in the photo code", () => {
    const files = [...read("components/studio"), ...read("components/scan"), ...["lib/photo.ts", "lib/face.ts", "lib/face-points.ts", "lib/color/scan.ts"].map((f) => [f, readFileSync(f, "utf8")] as const)];
    expect(files.length).toBeGreaterThanOrEqual(9);
    for (const [path, source] of files) expect(SERIALIZE.test(source), path).toBe(false);
  });
  it("ships a CSP that blocks connections to other origins", async () => {
    const rules = await nextConfig.headers!();
    const csp = rules[0]!.headers.find((h) => h.key === "Content-Security-Policy")!.value;
    for (const directive of ["connect-src 'self'", "form-action 'self'", "img-src 'self' blob: data:", "default-src 'self'"]) expect(csp).toContain(directive);
    expect(csp).not.toMatch(/https?:|\*/);
    // GitHub Pages cannot send headers, so the same rules go in a meta tag there.
    for (const directive of contentSecurityPolicy(false)) expect(csp).toContain(directive.split(" ")[0]);
    expect(readFileSync("app/layout.tsx", "utf8")).toContain('httpEquiv="Content-Security-Policy"');
  });
});

describe("share link", () => {
  it("contains only the season and four scores, and survives a round trip", () => {
    for (const answers of Object.values(PERSONAS)) {
      const result = analyze(answers);
      const hash = encodeShare(result.primary, result.profile);
      expect(hash).toMatch(/^#s=[a-z-]+&a=-?\d+(,-?\d+){3}$/);
      expect(decodeShare(hash)?.primary).toBe(result.primary);
    }
  });
  it("rejects malformed links", () => {
    for (const bad of ["", "#", "#s=soft-autumn", "#a=1,2,3", "#a=999,0,0,0", "#a=x,0,0,0", "#a=1,2,3,4,5"]) expect(decodeShare(bad), bad).toBeNull();
  });
});

it("keeps nothing from a test photo beyond three colors and light checks", () => {
  const stored = cleanScan({ skin: "#BF8963", brow: "#2A1F1B", eye: "red", whiteBalanced: true, warnings: ["dark", "nope"], pixels: "data:image/png;base64,AAAA" });
  expect(stored).toEqual({ skin: "#BF8963", brow: "#2A1F1B", eye: null, whiteBalanced: true, warnings: ["dark"] });
  expect(cleanScan({ skin: "data:image/png" })).toBeNull();
});

it("drops stored answers that no longer match a question", () => {
  expect(cleanAnswers({ olive: { option: "yes" }, eyes: { option: "purple" }, nope: { option: "a" }, foundation: 3 })).toEqual({ olive: { option: "yes" } });
  expect(cleanAnswers("broken")).toEqual({});
});
