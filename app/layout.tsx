import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Toaster } from "@/components/toaster";
import { contentSecurityPolicy } from "@/lib/csp";
import { BRAND, OG_IMAGE, SITE_URL } from "@/lib/site";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], axes: ["SOFT"], variable: "--font-fraunces", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex", display: "swap" });

const title = `${BRAND} | Personal color test for Indonesian skin`;
const description =
  "Take a photo to find your season, then get a palette for makeup, hair, jewelry and clothes. Free, and your photo stays on your device.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: `%s | ${BRAND}` },
  description,
  applicationName: BRAND,
  openGraph: { type: "website", locale: "en_US", siteName: BRAND, title, description, images: [OG_IMAGE] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#FFF7F8", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${fraunces.variable} ${jakarta.variable} ${plex.variable}`}>
      {process.env.NEXT_PUBLIC_CSP_META && <head><meta httpEquiv="Content-Security-Policy" content={contentSecurityPolicy(false).join("; ")} /></head>}
      <body className="flex min-h-dvh flex-col">
        <a href="#content" className="btn-primary fixed top-3 left-3 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
        <SiteHeader />
        <main id="content" className="flex-1">{children}</main>
        <SiteFooter />
        <Toaster />
      </body>
    </html>
  );
}
