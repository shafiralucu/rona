import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell flex flex-col items-start py-24">
      <h1 className="text-5xl">Page not found</h1>
      <p className="mt-4 max-w-md text-lg text-muted">The link may have a typo. Try the season list or the test.</p>
      <div className="mt-8 flex flex-wrap gap-3"><Link href="/analysis" className="btn-primary">Start the test</Link><Link href="/seasons" className="btn-secondary">See the 12 seasons</Link></div>
    </div>
  );
}
