"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const links = [
  { href: "/#coffees", label: "Coffees" },
  { href: "/#story", label: "Our story" },
  { href: "/#bean-to-cup", label: "Bean to cup" },
  { href: "/#faq", label: "FAQ" },
];

// `solid`: pages without a dark hero (privacy, not found) need the background from the start.
export default function Nav({ solid: always = false }: { solid?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const solid = always || scrolled;

  // Over the dark hero the nav is transparent; past it, it needs a background to stay readable.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight - 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        solid ? "bg-espresso/95 shadow-sm backdrop-blur" : "bg-transparent"
      }`}
    >
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-6xl items-center justify-between px-5 py-2 text-cream md:px-8"
      >
        <Link href="/#top" className="inline-flex min-h-11 items-center font-display text-xl font-semibold tracking-tight">
          Ember
        </Link>

        <ul className="hidden items-center gap-8 text-sm md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="opacity-85 transition-opacity hover:opacity-100">
                {l.label}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/#contact"
              className="rounded-md border border-cream/60 px-4 py-2 transition-colors hover:bg-cream hover:text-ink"
            >
              Enquire
            </Link>
          </li>
        </ul>

        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-md md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          <span aria-hidden="true" className="text-2xl leading-none">
            {open ? "×" : "≡"}
          </span>
        </button>
      </nav>

      {open && (
        <ul id="mobile-menu" className="mx-5 mb-4 space-y-1 rounded-md bg-espresso p-3 text-cream md:hidden">
          {[...links, { href: "/#contact", label: "Enquire" }].map((l) => (
            <li key={l.href}>
              <Link href={l.href} onClick={() => setOpen(false)} className="block rounded-md px-3 py-3 hover:bg-ink/40">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
