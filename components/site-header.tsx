"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Logo } from "./logo";

const LINKS = [
  { href: "/seasons", label: "12 seasons" },
  { href: "/guide", label: "Guide" },
  { href: "/analysis/photo", label: "Photo studio" },
  { href: "/result", label: "My result" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => { if (menu.current) menu.current.open = false; };
  const current = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? "page" as const : undefined);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg">
      <div className="shell flex h-16 items-center justify-between gap-4">
        <Link href="/" onClick={close} className="inline-flex min-h-11 items-center"><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} aria-current={current(link.href)}
              className="inline-flex min-h-11 items-center rounded-full px-4 text-[0.95rem] font-medium hover:bg-blush-100 aria-[current=page]:text-berry aria-[current=page]:underline aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8">
              {link.label}
            </Link>
          ))}
          <Link href="/analysis" className="ml-2 inline-flex min-h-11 items-center rounded-full bg-berry px-5 text-[0.95rem] font-semibold text-white hover:bg-ink">Start the test</Link>
        </nav>
        <details ref={menu} className="group md:hidden" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
          <summary className="flex min-h-11 list-none items-center rounded-full border border-line bg-surface px-4 font-semibold text-berry [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Menu</span><span className="hidden group-open:inline">Close</span>
          </summary>
          <nav aria-label="Main" className="absolute inset-x-0 top-16 border-b border-line bg-surface px-5 py-3 shadow-card">
            {[{ href: "/analysis", label: "Start the test" }, ...LINKS].map((link) => (
              <Link key={link.href} href={link.href} onClick={close} aria-current={pathname === link.href ? "page" : undefined}
                className="flex min-h-12 items-center border-b border-line text-lg font-medium last:border-0 aria-[current=page]:text-berry">
                {link.label}
              </Link>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}
