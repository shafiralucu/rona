export const BRAND = "Rona Personal Analyzer";
export const TAGLINE = "Personal color test";

export const SOCIAL = {
  handle: "@shfrly",
  links: [
    { name: "Instagram", url: "https://www.instagram.com/shfrly" },
    { name: "Threads", url: "https://www.threads.com/@shfrly" },
  ],
};

/** Folder the site is served from, "" at a domain root. Next adds it to links; add it by hand to anything else. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Public address, used for metadata only. SITE_URL comes from the GitHub Pages workflow, the other from Vercel. */
export const SITE_URL = process.env.SITE_URL
  ? process.env.SITE_URL.replace(/\/$/, "")
  : process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000";

/** Listed explicitly because Next would add BASE_PATH twice to an image file in app/. */
export const OG_IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630, alt: `${BRAND}, a personal color test for Indonesian skin` };
