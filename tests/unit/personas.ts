import { activeQuestions } from "@/data/questions";
import type { Answers } from "@/lib/color/types";

/** Compact persona notation: "id=option" or "id=option~" for a slight difference. */
export function persona(source: string): Answers {
  const answers: Answers = {};
  for (const token of source.trim().split(/\s+/)) {
    const [id = "", raw = ""] = token.split("=");
    answers[id] = raw.endsWith("~") ? { option: raw.slice(0, -1), strength: "slight" } : { option: raw };
  }
  for (const question of activeQuestions(answers)) {
    if (!question.options.some((o) => o.id === answers[question.id]?.option))
      throw new Error(`Persona is missing a valid answer for ${question.id}`);
  }
  return answers;
}

export const PERSONAS = {
  warmLight: persona(`hair-context=natural skin-depth=light hair=light eyes=golden-brown contrast=medium foundation=pink olive=no jewelry=gold
    drape-white=a drape-coral=a drape-chroma-pink=b~ drape-value-blue=a drape-peach=a drape-chroma-teal=b~ drape-camel=b~ drape-value-rose=a drape-brick=a~ drape-dark=a`),
  coolSoft: persona(`hair-context=natural skin-depth=light-medium hair=ash-brown eyes=soft-brown contrast=low foundation=orange olive=no jewelry=silver
    drape-white=a~ drape-coral=b~ drape-chroma-pink=a drape-value-blue=a~ drape-peach=b drape-chroma-teal=a drape-camel=b~ drape-value-rose=b~ drape-brick=b~ drape-dark=a`),
  warmDeepOlive: persona(`hair-context=hijab skin-depth=tan eyes=black-brown contrast=medium foundation=grey olive=yes jewelry=gold
    drape-white=a drape-coral=a~ drape-chroma-pink=a~ drape-value-blue=b drape-peach=a~ drape-chroma-teal=b~ drape-camel=a~ drape-value-rose=b drape-brick=a drape-dark=b`),
  coolBrightHighContrast: persona(`hair-context=natural skin-depth=light hair=blue-black eyes=black-brown contrast=high foundation=neutral olive=no jewelry=unsure
    drape-white=b drape-coral=b~ drape-chroma-pink=b drape-value-blue=a~ drape-peach=b~ drape-chroma-teal=b drape-camel=b~ drape-value-rose=unsure drape-brick=b~ drape-dark=b`),
  neutralSoft: persona(`hair-context=dyed skin-depth=medium hair=brown-black eyes=soft-brown contrast=low foundation=neutral olive=sometimes jewelry=unsure
    drape-white=a~ drape-coral=unsure drape-chroma-pink=a drape-value-blue=unsure drape-peach=unsure drape-chroma-teal=a drape-camel=a~ drape-value-rose=unsure drape-brick=b~ drape-dark=a`),
  deepCool: persona(`hair-context=natural skin-depth=deep hair=blue-black eyes=black-brown contrast=medium foundation=orange olive=no jewelry=silver
    drape-white=b~ drape-coral=b~ drape-chroma-pink=b~ drape-value-blue=b drape-peach=b~ drape-chroma-teal=b~ drape-camel=b~ drape-value-rose=b drape-brick=b drape-dark=b`),
} satisfies Record<string, Answers>;
