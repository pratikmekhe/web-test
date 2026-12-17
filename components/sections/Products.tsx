import CoffeeBag from "@/components/CoffeeBag";

const coffees = [
  { name: "Monsoon Malabar", note: "Low acidity, earthy, a hint of spice", price: "₹650", band: "#3B2A20" },
  { name: "Chikmagalur Estate", note: "Chocolate, toasted nuts, a clean finish", price: "₹720", band: "#6E6259" },
  { name: "Araku Valley", note: "Bright, floral, ripe stone fruit", price: "₹780", band: "#C2410C" },
];

export default function Products() {
  return (
    <section id="coffees" className="py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <h2 className="reveal font-display text-3xl font-semibold md:text-5xl">Three coffees, one roaster</h2>
        <p className="reveal mt-3 max-w-lg text-muted">250 g bags, whole bean or ground for your brewer. Prices include shipping in India.</p>

        <ul className="mt-12 grid gap-8 md:grid-cols-3">
          {coffees.map((c) => (
            <li key={c.name} className="reveal flex flex-col">
              <div className="aspect-[4/5] overflow-hidden rounded-md transition-transform duration-300 hover:-translate-y-1">
                <CoffeeBag band={c.band} label={c.name} />
              </div>
              <div className="mt-4 flex items-baseline justify-between gap-4">
                <h3 className="font-display text-xl font-semibold">{c.name}</h3>
                <p className="shrink-0 font-medium">{c.price}</p>
              </div>
              <p className="mt-1 text-sm text-muted">{c.note}</p>
              <a
                href="#contact"
                className="mt-4 self-start text-sm font-medium underline decoration-ink/30 underline-offset-4 hover:decoration-ember"
              >
                Add to enquiry
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
