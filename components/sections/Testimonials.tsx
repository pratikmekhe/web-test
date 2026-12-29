import { getContent } from "@/lib/content";
import type { Review } from "@/lib/admin-config";

// Demo brand: the customers and quotes are invented. Use real words from real customers on a real site.
export default async function Testimonials() {
  const [lead, ...others] = await getContent<Review[]>("reviews");
  if (!lead) return null;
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
            <figure key={t.name + t.quote} className="reveal">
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
