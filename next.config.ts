import type { NextConfig } from "next";
import { contentSecurityPolicy } from "./lib/csp";

/** GitHub Pages serves plain files from a subfolder and cannot send headers. Set by .github/workflows/pages.yml. */
const isPages = process.env.GITHUB_PAGES === "true";
const basePath = isPages ? (process.env.PAGES_BASE_PATH ?? "") : "";
const csp = [...contentSecurityPolicy(process.env.NODE_ENV === "development"), "frame-ancestors 'none'"].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_CSP_META: isPages ? "true" : "" },
  ...(isPages
    ? { output: "export", basePath, trailingSlash: true }
    : {
        async headers() {
          return [
            {
              source: "/:path*",
              headers: [
                { key: "Content-Security-Policy", value: csp },
                { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                { key: "X-Content-Type-Options", value: "nosniff" },
                { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
              ],
            },
          ];
        },
      }),
};

export default nextConfig;
