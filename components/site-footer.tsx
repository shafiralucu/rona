import Link from "next/link";
import { DISCLAIMER_SHORT } from "@/data/disclaimer";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="shell grid gap-8 py-12 md:grid-cols-[1.4fr_1fr]">
        <div className="max-w-md">
          <Logo />
          <p className="mt-3 text-muted">
            {DISCLAIMER_SHORT} Check your result with real fabric and lipstick in daylight before you buy anything.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6">
          {[["/analysis", "Start the test"], ["/seasons", "12 seasons"], ["/analysis/photo", "Photo studio"], ["/guide", "Guide"], ["/guide#privacy", "Photo privacy"], ["/guide#disclaimer", "Disclaimer"], ["/result", "My result"]].map(([href, label]) => (
            <Link key={href} href={href ?? "/"} className="inline-flex min-h-11 items-center font-medium hover:text-berry hover:underline">{label}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
