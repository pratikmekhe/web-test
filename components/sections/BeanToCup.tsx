"use client";

import { useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const steps = [
  { n: "01", title: "Sourced", text: "We buy green beans directly from four family estates in the Western and Eastern Ghats." },
  { n: "02", title: "Roasted", text: "Small 5 kg batches, roasted twice a week and tasted before a single bag is sealed." },
  { n: "03", title: "Shipped", text: "Packed the next morning and on its way to you - at your door within seven days of roasting." },
];

// Pinned scroll story. While it is pinned, the scroll also plays a short video of a hand grinder
// coming apart (scroll down plays forward, up plays back; it never plays by itself).
// Without JS, or with reduced motion, the three steps are simply stacked and the grinder is a still.
export default function BeanToCup() {
  const section = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const root = section.current!;
        const vid = video.current!;
        const items = gsap.utils.toArray<HTMLElement>(".step", root);
        root.classList.add("is-pinned");
        gsap.set(items, { autoAlpha: 0, y: 40 });
        gsap.set(items[0], { autoAlpha: 1, y: 0 });

        // The scroll video (~0.5 MB) loads only when the section is near the screen.
        let target = 0;
        let shown = 0;
        let raf = 0;
        const io = new IntersectionObserver(
          (entries) => {
            if (!entries.some((e) => e.isIntersecting)) return;
            io.disconnect();
            vid.src = "/images/exploded-scrub.mp4";
            vid.load();
          },
          { rootMargin: "100% 0px" },
        );
        io.observe(root);

        // One animation-frame loop eases the video towards the scroll position. The easing follows time, so a
        // slow device shows fewer pictures but doesn't fall behind. A new seek starts only once the last one has
        // finished, or seeks cancel each other. The loop stops when the video has caught up.
        let last = 0;
        const tick = (now: number) => {
          const dt = last ? Math.min(100, now - last) : 16;
          last = now;
          shown += (target - shown) * (1 - Math.exp(-dt / 75));
          if (Math.abs(target - shown) < 0.0005) shown = target;
          let settled = shown === target;
          if (vid.readyState >= 1 && vid.duration) {
            const t = Math.min(vid.duration - 0.05, Math.max(0, shown * vid.duration));
            if (Math.abs(vid.currentTime - t) > 0.01) {
              if (!vid.seeking) vid.currentTime = t;
              settled = false;
            }
          }
          raf = settled ? 0 : requestAnimationFrame(tick);
          if (!raf) last = 0;
        };
        const wake = () => {
          if (!raf) raf = requestAnimationFrame(tick);
        };
        const onReady = () => {
          vid.classList.add("is-ready");
          wake();
        };
        vid.addEventListener("loadeddata", onReady);

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: () => `+=${window.innerHeight * 2}`,
            pin: true,
            scrub: 0.5,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              target = self.progress;
              wake();
            },
          },
        });
        items.slice(1).forEach((item, i) => {
          tl.to(items[i], { autoAlpha: 0, y: -40, duration: 1 }).to(item, { autoAlpha: 1, y: 0, duration: 1 }, "<0.3");
        });
        tl.to({}, { duration: 0.6 }); // hold the last step briefly before letting go

        return () => {
          cancelAnimationFrame(raf);
          io.disconnect();
          vid.removeEventListener("loadeddata", onReady);
          vid.classList.remove("is-ready");
          root.classList.remove("is-pinned");
        };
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
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 md:grid-cols-2 md:gap-16 md:px-8">
        <div className="md:order-2">
          {/* Exploded still: what reduced-motion and no-JS visitors see, and what shows until the video loads. */}
          <div className="relative aspect-video overflow-hidden rounded-md bg-cream">
            <Image
              src="/images/exploded-still.webp"
              alt="A wooden hand coffee grinder taken apart: the crank handle, nut and steel bowl floating above its body"
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
            <video
              ref={video}
              muted
              playsInline
              preload="none"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 [&.is-ready]:opacity-100"
            />
          </div>
        </div>
        <div className="md:order-1">
          <h2 id="btc-title" className="text-xs uppercase tracking-[0.2em] text-cream/70">From bean to cup</h2>
          <ol className="relative mt-8 grid gap-14 group-[.is-pinned]/pin:min-h-[16rem] group-[.is-pinned]/pin:gap-0 md:group-[.is-pinned]/pin:min-h-[18rem]">
            {steps.map((s) => (
              <li key={s.n} className="step max-w-2xl group-[.is-pinned]/pin:absolute group-[.is-pinned]/pin:inset-x-0 group-[.is-pinned]/pin:top-0">
                <p className="font-display text-5xl font-semibold text-ember md:text-8xl">{s.n}</p>
                <h3 className="mt-2 font-display text-3xl font-semibold md:text-5xl">{s.title}</h3>
                <p className="mt-4 max-w-lg text-lg text-cream/80">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
