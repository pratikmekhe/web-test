"use client";

import { useEffect, useRef, useState } from "react";

// Slow background video laid over the hero photo. The photo (rendered underneath by Hero)
// is what loads first and what reduced-motion visitors see: the video is never loaded for them.
// It fades in only once it is actually playing, so there is no black flash.
export default function HeroVideo({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [allowed, setAllowed] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      setAllowed(!mq.matches);
      if (mq.matches) {
        ref.current?.pause();
        setPlaying(false);
      }
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // Play only while the hero is on screen: a video nobody sees still costs battery and smoothness.
  useEffect(() => {
    const v = ref.current;
    if (!allowed || !v) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    io.observe(v);
    return () => io.disconnect();
  }, [allowed]);

  if (!allowed) return null;

  return (
    <video
      ref={ref}
      className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${playing ? "opacity-100" : "opacity-0"} ${className}`}
      src="/images/hero.mp4"
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden="true"
      onPlaying={() => setPlaying(true)}
    />
  );
}
