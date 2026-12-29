import type { Metadata } from "next";
import { SeasonExplorer } from "@/components/season/explorer";

export const metadata: Metadata = {
  title: "The 12 personal color seasons",
  description: "Browse the 12 personal color seasons. Filter by warm or cool, light or deep, soft or bright.",
  alternates: { canonical: "/seasons" },
};

export default function SeasonsPage() {
  return (
    <div className="shell py-12 lg:py-16">
      <h1 className="max-w-3xl text-[2.6rem] sm:text-6xl">The 12 seasons</h1>
      <p className="mt-5 mb-8 max-w-2xl text-lg text-muted">
        Warm or cool describes temperature. Light or deep describes depth. Soft or bright describes clarity. Filter by any of them.
      </p>
      <SeasonExplorer />
    </div>
  );
}
