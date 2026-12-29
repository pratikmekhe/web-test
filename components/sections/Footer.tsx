import type { ContactDetails } from "@/lib/admin-config";
import { getContent } from "@/lib/content";

export default async function Footer() {
  const { place, email } = await getContent<ContactDetails>("contact");
  return (
    <footer className="border-t border-ink/10 py-12 text-sm text-muted">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 md:flex-row md:items-center md:justify-between md:px-8">
        <p className="font-display text-lg font-semibold text-ink">Ember Coffee Roasters</p>
        <p className="min-w-0 [overflow-wrap:anywhere]">{place} · {email}</p>
        <p>© 2026 Ember Coffee Roasters. A demo brand.</p>
      </div>
    </footer>
  );
}
