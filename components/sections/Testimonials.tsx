// Demo brand: these customers and quotes are invented. Use real words from real customers on a real site.
const lead = {
  quote: "The Araku tastes like it was roasted yesterday - because it was. I've stopped buying supermarket coffee.",
  name: "Priya N.",
  coffee: "Araku Valley",
};
const others = [
  { quote: "Monsoon Malabar in my moka pot every morning. Smooth, never bitter.", name: "Rahul S.", coffee: "Monsoon Malabar" },
  { quote: "They answered my grind question within an hour. Lovely people.", name: "Ananya K.", coffee: "Chikmagalur Estate" },
];

export default function Testimonials() {
  return (
    <section aria-labelledby="testimonials-title" className="bg-espresso py-24 text-cream md:py-32">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <h2 id="testimonials-title" className="sr-only">What customers say</h2>
        <figure className="reveal max-w-3xl">
          <blockquote className="font-display text-2xl leading-snug md:text-4xl">“{lead.quote}”</blockquote>
          <figcaption className="mt-6 text-sm opacity-80">
            {lead.name} · <span className="text-ember">{lead.coffee}</span>
          </figcaption>
        </figure>
        <div className="mt-16 grid gap-10 md:grid-cols-2 md:pl-24">
          {others.map((t) => (
            <figure key={t.name} className="reveal">
              <blockquote className="text-lg opacity-90">“{t.quote}”</blockquote>
              <figcaption className="mt-3 text-sm opacity-70">
                {t.name} · {t.coffee}
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-12 text-xs opacity-50">Demo site: reviews are illustrative.</p>
      </div>
    </section>
  );
}
