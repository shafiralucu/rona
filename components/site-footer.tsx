import Link from "next/link";
import { DISCLAIMER_SHORT } from "@/data/disclaimer";
import { SOCIAL } from "@/lib/site";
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
          <p className="mt-5 font-semibold">Follow {SOCIAL.handle}</p>
          <ul className="flex gap-6">
            {SOCIAL.links.map(({ name, url }) => (
              <li key={name}><a href={url} target="_blank" rel="noreferrer" aria-label={`${SOCIAL.handle} on ${name}`} className="inline-flex min-h-11 items-center font-medium text-berry underline underline-offset-4 hover:text-ink">{name}</a></li>
            ))}
          </ul>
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
