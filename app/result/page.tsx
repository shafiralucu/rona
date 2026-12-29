import type { Metadata } from "next";
import { ResultView } from "@/components/result/result-view";

export const metadata: Metadata = {
  title: "Your personal color result",
  description: "Your season, palette and makeup guide.",
  robots: { index: false, follow: true },
};

export default function ResultPage() {
  return <ResultView />;
}
