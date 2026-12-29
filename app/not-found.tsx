import type { Metadata } from "next";
import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/sections/Footer";

export const metadata: Metadata = { title: "Page not found | Ember Coffee Roasters" };

export default function NotFound() {
  return (
    <>
      <Nav solid />
      <main className="mx-auto flex min-h-[70svh] max-w-6xl flex-col items-start justify-center px-5 pb-24 pt-32 md:px-8">
        <h1 className="max-w-2xl font-display text-4xl font-semibold md:text-6xl">This page isn&apos;t on the shelf</h1>
        <p className="mt-6 max-w-md text-lg text-muted">The address may have a typo, or the page has moved. The coffee is still where it was.</p>
        <div className="mt-8 flex flex-wrap items-center gap-6">
          <Link href="/#coffees" className="rounded-md bg-ember px-6 py-3 font-medium text-cream">See the coffees</Link>
          <Link href="/#top" className="inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline">Back to the start</Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
