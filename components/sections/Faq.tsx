import { getContent } from "@/lib/content";
import type { Question } from "@/lib/admin-config";

export default async function Faq() {
  const faqs = await getContent<Question[]>("faq");
  if (!faqs.length) return null;
  return (
    <section id="faq" className="py-24 md:py-32">
      <div className="mx-auto max-w-3xl px-5 md:px-8">
        <h2 className="reveal font-display text-3xl font-semibold md:text-5xl">Questions</h2>
        <div className="mt-10 divide-y divide-ink/15 border-y border-ink/15">
          {faqs.map((f) => (
            <details key={f.question} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium hover:text-ember">
                {f.question}
                <span aria-hidden="true" className="text-2xl transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 whitespace-pre-line text-muted">{f.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
