import Link from "next/link";
import { Faq } from "@/components/faq";
import { HeroDrape } from "@/components/hero-drape";
import { SeasonCard } from "@/components/season-card";
import { HOME_FAQ } from "@/data/faq";
import { SEASON_LIST } from "@/data/seasons";

const STEPS = [
  { title: "Take a photo", body: "Use your phone or webcam in daylight, wearing a plain white or grey top. You can also upload one." },
  { title: "Check what we measured", body: "You see the colors of your skin, brows and eyes, and whether the light was good enough." },
  { title: "Get your season", body: "You see your season, a runner-up, a confidence level, and how each color led there." },
];

export default function Home() {
  return (
    <div>
      <section>
        <div className="shell grid items-center gap-12 pt-10 pb-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-16 lg:pb-24">
          <div className="animate-rise">
            <h1 className="text-[2.6rem] sm:text-6xl lg:text-[4.25rem]">Find the colors that suit your face</h1>
            <p className="mt-6 max-w-xl text-lg text-muted">
              A personal color test made for Indonesian and Southeast Asian skin. Take a photo and get a palette for makeup, hair, jewelry and clothes.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/analysis" className="btn-primary">Start the test</Link>
              <Link href="/seasons" className="btn-secondary">See the 12 seasons</Link>
            </div>
            <p className="mt-5 max-w-md text-sm text-muted">No account. Your photo is read on your device and never uploaded.</p>
          </div>
          <HeroDrape />
        </div>
      </section>

      <section className="border-y border-line bg-white" aria-labelledby="how">
        <div className="shell py-16 lg:py-20">
          <h2 id="how" className="text-4xl sm:text-5xl">How it works</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3 md:gap-10">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <h3 className="text-2xl">{i + 1}. {step.title}</h3>
                <p className="mt-2 text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="seasons">
        <div className="shell py-16 lg:py-20">
          <h2 id="seasons" className="text-4xl sm:text-5xl">The 12 seasons</h2>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            A season combines three things: warm or cool, light or deep, soft or bright. Many people sit between two neighbors.
          </p>
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {SEASON_LIST.map((s) => <li key={s.id}><SeasonCard season={s} /></li>)}
          </ul>
        </div>
      </section>

      <section className="border-y border-line bg-bg-soft" aria-label="Accuracy and privacy">
        <div className="shell grid gap-10 py-16 md:grid-cols-2 md:gap-16 lg:py-20">
          <div>
            <h2 className="text-3xl sm:text-4xl">Accuracy</h2>
            <p className="mt-4">No selfie or online test can be 100% accurate. Light, white balance, makeup, filters and your screen all change what you see.</p>
            <p className="mt-3">A photo result reaches Medium confidence at most. If it says Needs another drape, retake the photo in better light or compare your top two palettes.</p>
          </div>
          <div>
            <h2 className="text-3xl sm:text-4xl">Photo privacy</h2>
            <p className="mt-4">Photos open and stay in your browser. They are never uploaded or saved, and they are gone when you close the page.</p>
            <p className="mt-3">We save three measured colors on this device so your result is still here next time. A shared link contains your season and four scores.</p>
            <Link href="/guide#privacy" className="btn-quiet mt-2 -ml-3">More about privacy</Link>
          </div>
        </div>
      </section>

      <section className="bg-white" aria-labelledby="faq">
        <div className="shell grid gap-8 py-16 lg:grid-cols-[1fr_1.6fr] lg:gap-16 lg:py-20">
          <div>
            <h2 id="faq" className="text-4xl sm:text-5xl">Questions</h2>
            <Link href="/analysis" className="btn-primary mt-8 max-lg:hidden">Start the test</Link>
          </div>
          <Faq items={HOME_FAQ} />
          <Link href="/analysis" className="btn-primary lg:hidden">Start the test</Link>
        </div>
      </section>
    </div>
  );
}
