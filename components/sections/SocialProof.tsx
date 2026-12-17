// Demo brand: these figures are invented (see CLAUDE.md). Use true numbers on a real site.
const facts = [
  { value: "7 days", label: "from roaster to your door, at most" },
  { value: "4 estates", label: "in Karnataka, Kerala and Andhra" },
  { value: "4.8 / 5", label: "average from 1,200 reviews" },
];

export default function SocialProof() {
  return (
    <section aria-label="Why people trust Ember" className="border-b border-ink/10">
      <ul className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-3 md:px-8">
        {facts.map((f) => (
          <li key={f.value} className="reveal">
            <p className="font-display text-3xl font-semibold">{f.value}</p>
            <p className="mt-1 text-sm text-muted">{f.label}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
