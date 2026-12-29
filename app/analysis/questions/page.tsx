import type { Metadata } from "next";
import { Quiz } from "@/components/quiz/quiz";

export const metadata: Metadata = {
  title: "Personal color test without a photo",
  description: "Find your season by comparing colors near your face and answering questions. No camera needed. Works if you wear a hijab or dye your hair.",
  alternates: { canonical: "/analysis/questions" },
};

export default function QuestionsPage() {
  return <Quiz />;
}
