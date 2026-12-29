import type { Metadata } from "next";
import Link from "next/link";
import { Faq, type FaqItem } from "@/components/faq";
import { DISCLAIMER } from "@/data/disclaimer";

export const metadata: Metadata = {
  title: "Guide to undertone, olive skin and draping",
  description: "How undertone differs from skin depth, how to recognize olive skin, what sawo matang and kuning langsat mean for color, and how to test your season with fabric and lipstick.",
  alternates: { canonical: "/guide" },
};

const TOPICS = [
  { id: "undertone", title: "Undertone and skin depth", body: [
    "Skin depth is how light or dark your skin is. Undertone is the direction of its base color: warm (yellow, peach, golden), cool (pink, bluish red), or neutral in between.",
    "The two are independent. Light skin can be very warm and deep skin can be very cool. A tan changes your depth, while undertone tends to stay the same.",
  ] },
  { id: "olive", title: "Olive skin", body: [
    "Olive is a green cast on top of the undertone. Olive skin can be warm, cool or neutral, so your result shows it as a separate note.",
    "Common signs: yellow foundation turns orange, pink foundation looks like a mask, and neutral shades sometimes look grey. Look for shades labelled olive or neutral, and test them from your jaw down to your neck.",
  ] },
  { id: "sawo-matang", title: "Sawo matang and kuning langsat", body: [
    "Both terms describe how skin looks overall. Neither one tells you a season. Someone with sawo matang skin can suit cool fuchsia, and kuning langsat skin can turn out neutral or olive.",
    "Most Indonesians have dark hair and eyes. If the test counted that as deep, nearly everyone would get a Deep or Winter result. We treat dark brows and eyes as the normal starting point and give them little weight.",
  ] },
  { id: "lighting", title: "Lighting", body: [
    "Yellow bulbs make all skin look warm, and bluish white lamps do the opposite. Painted walls and bright clothes also reflect onto your face.",
    "Use daylight near a window or outdoor shade, roughly between 9 am and 3 pm. Harsh direct sun washes out skin color. Turn off the room lights and wear a white or grey top.",
  ] },
  { id: "two-studios", title: "Why two studios can disagree", body: [
    "There is no official standard. Studios use different fabrics, lamps and season systems. Korean-style studios often add subtypes, and the 12-tone tradition draws its lines elsewhere.",
    "If your two results are neighbors, such as Soft Summer and Soft Autumn, both may be reasonable. Start with colors that appear in both palettes, then see which temperature looks better on you.",
  ] },
  { id: "privacy", title: "What happens to your photo", body: [
    "The test and the photo studio open your image in browser memory. There is no upload, and the site tells your browser to refuse connections to other servers. The photo is gone when you delete it, reload or close the page.",
    "Your device stores three average colors from the test photo (skin, brows, eyes) and which light checks failed. If you answer questions instead, it stores your answers. Shared links contain only the season and four scores.",
  ] },
  { id: "shades", title: "How makeup shades are picked", body: [
    "Base: we compare the lightness of your skin with the depth number in Make Over's shade codes, and your undertone with the letter (W warm, N neutral, C cool). You get one shade to try first, plus one lighter and one darker.",
    "Lipstick and blush: we look for the product colors closest to your season's makeup colors, and leave out lipsticks lighter than your skin and blushes much lighter than it. If nothing is close enough, we say so.",
    "Only brands that publish shade names and color codes on their own website are included. For now that is Make Over and Somethinc.",
  ] },
  { id: "disclaimer", title: "Disclaimer", body: DISCLAIMER },
];

const VERIFY = [
  "Face a window in daylight with a bare face. Tie your hair back or wear a white hijab.",
  "Get two plain fabrics, one from each of your top two palettes. Clothes work too.",
  "Hold each one right under your chin and switch every five seconds.",
  "Watch your face while you switch. Look at under-eye shadows, smile lines and how even your skin looks.",
  "Repeat with two lipsticks of similar depth, one warm and one cool.",
  "Take photos in the same spot and light, then ask a friend to choose without telling them which is which.",
];

const FAQ: FaqItem[] = [
  { q: "Can my season change?", a: "Undertone tends to stay stable. Contrast and depth can shift, for example when hair turns grey or skin tans. Retake the test if your coloring has changed a lot." },
  { q: "I am neutral. Do I still have a season?", a: "Yes. When temperature is in the middle, depth and clarity decide. Light, Deep, Soft and Bright each have a warm and a cool version that sit close together." },
  { q: "I got a different result from a second photo. Why?", a: "The light or camera settings were probably different. Take both in the same spot in daylight with the same white or grey top. If they still differ, you are likely between those two seasons." },
  { q: "My phone screen looks yellow. Does that matter?", a: "Yes. It does not change the photo test, but it changes how the palettes look to you. Turn off night mode and True Tone before you compare colors on screen." },
  { q: "Why is my favorite brand missing?", a: "We only list shades whose name and color code we could check on the brand's own website. For other brands, use the shade families in your result, such as coral peach or blue-based berry, and match them at the counter." },
];

export default function GuidePage() {
  return (
    <div>
      <div className="shell py-12 lg:py-16">
        <h1 className="max-w-3xl text-[2.6rem] sm:text-6xl">Personal color guide</h1>
        <p className="mt-5 max-w-2xl text-lg text-muted">Short explanations of the terms used in the test, with notes for sawo matang, kuning langsat and olive skin.</p>
      </div>
      <div className="border-y border-line bg-white">
        <div className="shell grid gap-10 py-14 lg:grid-cols-[15rem_1fr] lg:gap-16 lg:py-20">
          <nav aria-label="Guide contents" className="lg:sticky lg:top-24 lg:self-start">
            <ul className="border-t border-line">
              {[...TOPICS, { id: "check", title: "Check with fabric and lipstick" }, { id: "faq", title: "More questions" }].map((t) => (
                <li key={t.id} className="border-b border-line"><a href={`#${t.id}`} className="flex min-h-11 items-center py-2 text-[0.95rem] leading-snug font-medium hover:text-berry">{t.title}</a></li>
              ))}
            </ul>
          </nav>
          <div className="grid max-w-2xl gap-14">
            {TOPICS.map((topic) => (
              <section key={topic.id} id={topic.id}>
                <h2 className="text-3xl sm:text-4xl">{topic.title}</h2>
                {topic.body.map((p) => <p key={p.slice(0, 24)} className="mt-4 text-lg">{p}</p>)}
              </section>
            ))}
            <section id="check">
              <h2 className="text-3xl sm:text-4xl">Check with fabric and lipstick</h2>
              <ol className="mt-5 grid list-decimal gap-3 pl-6 text-lg marker:font-semibold marker:text-berry">
                {VERIFY.map((step) => <li key={step} className="pl-2">{step}</li>)}
              </ol>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/analysis" className="btn-primary">Start the test</Link>
                <Link href="/analysis/photo" className="btn-secondary">Open the photo studio</Link>
              </div>
            </section>
            <section id="faq">
              <h2 className="mb-6 text-3xl sm:text-4xl">More questions</h2>
              <Faq items={FAQ} />
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
