export type FaqItem = { q: string; a: string };

export function Faq({ items }: { items: FaqItem[] }) {
  return (
    <div className="border-t border-line">
      {items.map((item) => (
        <details key={item.q} className="group border-b border-line">
          <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-4 text-lg font-semibold hover:text-berry [&::-webkit-details-marker]:hidden">
            {item.q}
            <svg viewBox="0 0 20 20" className="size-5 shrink-0 text-berry transition-transform group-open:rotate-45" aria-hidden="true"><path d="M10 3v14M3 10h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </summary>
          <p className="max-w-2xl pb-5 text-muted">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
