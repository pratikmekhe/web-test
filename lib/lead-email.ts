// cinematic-web: emails each saved enquiry to the right inbox, through Resend's API (no package needed).
// Server only. Off until RESEND_API_KEY, LEADS_EMAIL_FROM and LEADS_EMAIL_TO are all set.
//   LEADS_EMAIL_FROM    "Ember website <website@example.com>"  (a domain verified in Resend)
//   LEADS_EMAIL_TO      where enquiries go: "hello@example.com"
//   LEADS_EMAIL_ROUTES  optional, by topic: "jobs:hr@example.com,quote:sales@example.com"
// The browser may only send a topic NAME. It can never choose an address.
import "server-only";

function routes(): Map<string, string> {
  const map = new Map<string, string>();
  for (const pair of (process.env.LEADS_EMAIL_ROUTES ?? "").split(",")) {
    const i = pair.indexOf(":");
    if (i > 0) map.set(pair.slice(0, i).trim().toLowerCase(), pair.slice(i + 1).trim());
  }
  return map;
}

/** The topic if it is one the site owner set up, otherwise "" (anything else a visitor sends is ignored). */
export function knownTopic(value: unknown): string {
  const topic = String(value ?? "").trim().toLowerCase();
  return routes().has(topic) ? topic : "";
}

/** Never throws: the enquiry is already saved, so a failed email must not look like a failed form. */
export async function emailLead(l: { name: string; email: string; message: string; topic: string }): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.LEADS_EMAIL_FROM;
  const to = routes().get(l.topic) || process.env.LEADS_EMAIL_TO;
  if (!key || !from || !to) return;
  const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
  try {
    const res = await fetch(process.env.RESEND_API_URL ?? "https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: l.email, // "Reply" goes to the visitor
        subject: `Website enquiry${l.topic ? ` (${l.topic})` : ""}: ${oneLine(l.name).slice(0, 80)}`,
        text: `Name: ${oneLine(l.name)}\nEmail: ${l.email}\n${l.topic ? `Topic: ${l.topic}\n` : ""}\n${l.message}\n`, // plain text: nothing to escape
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("leads: email not sent, status", res.status);
  } catch (err) {
    console.error("leads: email not sent", err instanceof Error ? err.message : err);
  }
}
