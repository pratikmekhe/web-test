import type { ContactDetails } from "@/lib/admin-config";
import { getContent } from "@/lib/content";

export default async function Footer() {
  const { place, email } = await getContent<ContactDetails>("contact");
  return (
    <footer className="border-t border-ink/10 py-12 text-sm text-muted">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 md:flex-row md:items-center md:justify-between md:px-8">
        <p className="font-display text-lg font-semibold text-ink">Ember Coffee Roasters</p>
        <p className="min-w-0 [overflow-wrap:anywhere]">{place} · {email}</p>
        <p className="flex flex-wrap items-center gap-x-4">
          <a href="#deploy-check" hidden>test</a><a href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink">Privacy</a>
          <span>© 2026 Ember Coffee Roasters. A demo brand.</span>
        </p>
      </div>
    </footer>
  );
}
