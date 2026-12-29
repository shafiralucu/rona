import type { Metadata } from "next";
import { PhotoStudio } from "@/components/studio/photo-studio";

export const metadata: Metadata = {
  title: "Photo studio: virtual draping",
  description: "Try colors under your chin on your own photo. The photo is processed in your browser and never uploaded or saved.",
  alternates: { canonical: "/analysis/photo" },
};

export default function PhotoPage() {
  return <PhotoStudio />;
}
