import type { MetadataRoute } from "next";
import { SEASON_LIST } from "@/data/seasons";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/analysis", "/analysis/questions", "/analysis/photo", "/seasons", "/guide", ...SEASON_LIST.map((s) => `/seasons/${s.slug}`)];
  return paths.map((path) => ({ url: `${SITE_URL}${path}`, changeFrequency: "monthly", priority: path === "" ? 1 : 0.7 }));
}
