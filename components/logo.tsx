export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 font-display text-2xl font-semibold tracking-tight text-ink">
      <svg viewBox="0 0 24 28" className="h-7 w-6" aria-hidden="true">
        <path d="M0 28V12a12 12 0 0 1 24 0v16z" fill="var(--blush-200)" />
        <path d="M4 28V12a8 8 0 0 1 16 0v16z" fill="var(--blush-400)" />
        <path d="M8 28V12a4 4 0 0 1 8 0v16z" fill="var(--berry)" />
      </svg>
      <span>
        <span className="block leading-none">Rona</span>{" "}
        <span className="mt-1 block font-sans text-[0.7rem] leading-none font-semibold tracking-normal text-berry">Personal Analyzer</span>
      </span>
    </span>
  );
}
