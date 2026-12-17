"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const steps = [
  { n: "01", title: "Sourced", text: "We buy green beans directly from four family estates in the Western and Eastern Ghats." },
  { n: "02", title: "Roasted", text: "Small 5 kg batches, roasted twice a week and tasted before a single bag is sealed." },
  { n: "03", title: "Shipped", text: "Packed the next morning and on its way to you - at your door within seven days of roasting." },
];

// Pinned scroll story. Without JS, or with reduced motion, the three steps are simply stacked.
export default function BeanToCup() {
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const root = section.current!;
        const items = gsap.utils.toArray<HTMLElement>(".step", root);
        root.classList.add("is-pinned");
        gsap.set(items, { autoAlpha: 0, y: 40 });
        gsap.set(items[0], { autoAlpha: 1, y: 0 });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: () => `+=${window.innerHeight * 2}`,
            pin: true,
            scrub: 0.5,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });
        items.slice(1).forEach((item, i) => {
          tl.to(items[i], { autoAlpha: 0, y: -40, duration: 1 }).to(item, { autoAlpha: 1, y: 0, duration: 1 }, "<0.3");
        });
        tl.to({}, { duration: 0.6 }); // hold the last step briefly before letting go

        return () => root.classList.remove("is-pinned");
      });
    },
    { scope: section },
  );

  return (
    <section
      id="bean-to-cup"
      ref={section}
      aria-labelledby="btc-title"
      className="group/pin flex min-h-svh flex-col justify-center bg-ink py-24 text-cream md:py-32"
    >
      <div className="mx-auto w-full max-w-6xl px-5 md:px-8">
        <h2 id="btc-title" className="text-xs uppercase tracking-[0.2em] text-cream/70">From bean to cup</h2>
        <ol className="relative mt-8 grid gap-14 group-[.is-pinned]/pin:min-h-[18rem] group-[.is-pinned]/pin:gap-0">
          {steps.map((s) => (
            <li key={s.n} className="step max-w-2xl group-[.is-pinned]/pin:absolute group-[.is-pinned]/pin:inset-x-0 group-[.is-pinned]/pin:top-0">
              <p className="font-display text-6xl font-semibold text-ember md:text-8xl">{s.n}</p>
              <h3 className="mt-2 font-display text-3xl font-semibold md:text-5xl">{s.title}</h3>
              <p className="mt-4 max-w-lg text-lg text-cream/80">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
