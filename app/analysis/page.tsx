import type { Metadata } from "next";
import { Scan } from "@/components/scan/scan";

export const metadata: Metadata = {
  title: "Personal color test from a photo",
  description: "Take a photo with your phone or webcam and get your personal color season. The photo is read on your device and never uploaded.",
  alternates: { canonical: "/analysis" },
};

export default function AnalysisPage() {
  return <Scan />;
}
