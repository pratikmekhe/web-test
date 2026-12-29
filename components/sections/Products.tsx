import Image from "next/image";
import CoffeeBag from "@/components/CoffeeBag";
import type { Coffee } from "@/lib/admin-config";
import { getContent } from "@/lib/content";

// The label colours belong to the design; the client edits names, notes, prices and photos.
const bands = ["#3B2A20", "#6E6259", "#C2410C"];
const words = ["", "One coffee", "Two coffees", "Three coffees", "Four coffees", "Five coffees", "Six coffees"];
const rupees = new Intl.NumberFormat("en-IN");
export default async function Products() {
  const coffees = await getContent<Coffee[]>("coffees");
  if (!coffees.length) return null;
  return (
    <section id="coffees" className="py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <div className="grid items-center gap-8 md:grid-cols-[1fr_16rem] md:gap-12">
          <div>
            <h2 className="reveal font-display text-3xl font-semibold md:text-5xl">{words[coffees.length]}, one roaster</h2>
            <p className="reveal mt-3 max-w-lg text-muted">250 g bags, whole bean or ground for your brewer. Prices include shipping in India.</p>
          </div>
          {/* AI-generated photo (Higgsfield, see assets-plan.md); the cards below keep their drawn bags. */}
          <div className="reveal relative aspect-[4/3] overflow-hidden rounded-md md:aspect-[4/5]">
            <Image
              src="/images/product-beans.webp"
              alt="A kraft paper coffee bag beside a small ceramic bowl of dark roasted beans on an oak table"
              fill
              sizes="(min-width: 768px) 16rem, 100vw"
              className="object-cover object-[50%_45%]"
            />
          </div>
        </div>

        <ul className="mt-12 grid gap-8 md:grid-cols-3">
          {coffees.map((c, i) => (
            <li key={c.name} className="reveal flex flex-col">
              <div className="relative aspect-[4/5] overflow-hidden rounded-md transition-transform duration-300 hover:-translate-y-1">
                {c.photo
                  ? <Image src={c.photo.src} alt={c.photo.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                  : <CoffeeBag band={bands[i % bands.length]} label={c.name} />}
              </div>
              <div className="mt-4 flex items-baseline justify-between gap-4">
                <h3 className="font-display text-xl font-semibold">{c.name}</h3>
                <p className="shrink-0 font-medium">{c.soldOut ? "Sold out" : `₹${rupees.format(c.price)}`}</p>
              </div>
              <p className="mt-1 text-sm text-muted">{c.note}</p>
              <a
                href="#contact"
                className="mt-1 inline-flex min-h-11 items-center self-start text-sm font-medium underline decoration-ink/30 underline-offset-4 hover:decoration-ember"
              >
                {c.soldOut ? "Ask when it's back" : "Add to enquiry"}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
