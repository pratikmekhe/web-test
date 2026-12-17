const faqs = [
  { q: "How fresh is the coffee when it arrives?", a: "We roast on Mondays and Thursdays and ship the next day, so every bag reaches you within seven days of roasting." },
  { q: "Whole bean or ground?", a: "Whole bean keeps longest. If you choose ground, tell us your brewer - French press, pour-over, moka pot or espresso - and we grind to suit it." },
  { q: "Where do you deliver?", a: "Anywhere in India. Metro cities usually get their order in two to three days." },
  { q: "How should I store it?", a: "In the resealable bag, squeezed of air, away from heat and light. Not in the fridge." },
  { q: "Do you supply cafes or offices?", a: "Yes. Send an enquiry with roughly how much you use each month and we'll suggest a blend and a price." },
];

export default function Faq() {
  return (
    <section id="faq" className="py-24 md:py-32">
      <div className="mx-auto max-w-3xl px-5 md:px-8">
        <h2 className="reveal font-display text-3xl font-semibold md:text-5xl">Questions</h2>
        <div className="mt-10 divide-y divide-ink/15 border-y border-ink/15">
          {faqs.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium hover:text-ember">
                {f.q}
                <span aria-hidden="true" className="text-2xl transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
