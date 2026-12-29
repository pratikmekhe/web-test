import Image from "next/image";
import HeroVideo from "@/components/HeroVideo";

// Same framing for the photo and the video (the video was made from the photo, see assets-plan.md).
const framing = "object-cover object-[55%_center] landscape:object-left";

export default function Hero() {
  return (
    <section id="top" className="relative flex min-h-svh items-end overflow-hidden bg-espresso text-cream">
      {/* AI-generated still (Higgsfield): loads first, and is all that reduced-motion visitors see. */}
      <Image
        src="/images/hero-test.webp"
        alt="A handmade ceramic cup of black coffee with steam rising, beside roasted beans on an oak table by a window"
        fill
        preload
        sizes="100vw"
        className={framing}
      />
      {/* Steam-only video made from the photo; fades in over it once playing. */}
      <HeroVideo className={framing} />
      {/* Gradient only where the text sits, so the photo stays bright. */}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-tr from-ink/80 via-ink/30 to-transparent" />

      <div className="relative mx-auto w-full max-w-6xl px-5 pt-20 pb-20 md:px-8 md:pb-28 [@media(max-height:480px)]:pb-6">
        <div className="max-w-xl">
          <p className="text-xs uppercase tracking-[0.2em] opacity-80">Small-batch · Bengaluru</p>
          <h1 className="mt-4 font-display text-4xl leading-[1.05] font-semibold tracking-tight md:text-6xl [@media(max-height:480px)]:text-4xl">
            Coffee roasted this week, not last season.
          </h1>
          <p className="mt-5 max-w-md text-lg opacity-90">
            Single-estate beans from India&apos;s hills, roasted in small batches and shipped within seven days.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <a
              href="#coffees"
              className="rounded-md bg-ember px-6 py-3 font-medium text-cream transition-transform hover:-translate-y-0.5"
            >
              Shop coffee
            </a>
            <a href="#story" className="group inline-flex min-h-11 items-center gap-1 font-medium underline-offset-4 hover:underline">
              Our story <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1">→</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
