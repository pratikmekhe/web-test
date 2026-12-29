// cinematic-web: checks content against admin-config.ts. Used by the editor (for quick messages) and again by the
// server (which decides). Anything not described in the config is dropped.
import { admin, type Field, type Item, type Part, type Picture } from "./admin-config";

export type Problems = Record<string, string>; // "2.answer" → message
const MEDIA = /^\/api\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SITE_FILE = /^\/(?!\/)(?!.*\.\.)[\w\-./]+\.(webp|avif|png|jpe?g)$/i;
const LINK = /^(https:\/\/[^\s"'<>\\]+|mailto:[^\s"'<>\\]+|tel:[+\d][\d\s\-()]*|\/(?![/\\])[^\s"'<>\\]*|#[\w-]*)$/i;

export const partOf = (key: string): Part | undefined => admin.parts.find((p) => p.key === key);
export const emptyItem = (part: Part): Item =>
  Object.fromEntries(part.fields.map((f) => [f.key, f.type === "yesno" ? false : f.type === "number" ? f.min : f.type === "image" ? null : f.type === "choice" ? f.options[0] : ""]));

function checkField(f: Field, raw: unknown): { value: Item[string]; problem?: string } {
  const need = f.required ? "Please fill this in." : undefined;
  switch (f.type) {
    case "yesno": return { value: raw === true };
    case "number": {
      const n = typeof raw === "number" ? raw : raw === "" || raw === null || raw === undefined ? NaN : Number(raw);
      return Number.isFinite(n) && n >= f.min && n <= f.max ? { value: n } : { value: f.min, problem: `Please give a number from ${f.min} to ${f.max}.` };
    }
    case "choice": return f.options.includes(raw as string) ? { value: raw as string } : { value: f.options[0], problem: "Please choose one." };
    case "image": {
      if (raw === null || raw === undefined) return { value: null, problem: f.required ? "Please add a picture." : undefined };
      const p = raw as Partial<Picture>;
      const src = String(p.src ?? "");
      const width = Math.round(Number(p.width));
      const height = Math.round(Number(p.height));
      if ((!MEDIA.test(src) && !SITE_FILE.test(src)) || !(width > 0 && width < 10000) || !(height > 0 && height < 10000)) return { value: null, problem: "Please add the picture again." };
      const alt = String(p.alt ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
      return { value: { src, alt, width, height }, problem: alt ? undefined : "Please say in a few words what the picture shows, for people who can't see it." };
    }
    case "date": {
      const s = String(raw ?? "").trim();
      if (!s) return { value: "", problem: need };
      const real = /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
      return { value: real ? s : "", problem: real ? undefined : "Please choose a real date." };
    }
    case "link": {
      const s = String(raw ?? "").trim().slice(0, 500);
      if (!s) return { value: "", problem: need };
      return LINK.test(s) ? { value: s } : { value: "", problem: "Please start with https://, mailto:, tel: or / for a page on this site." };
    }
    default: {
      let s = String(raw ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "");
      s = (f.type === "text" ? s.replace(/\s+/g, " ") : s).trim();
      if (!s) return { value: "", problem: need };
      return s.length > f.max ? { value: s, problem: `Please keep this under ${f.max} characters (now ${s.length}).` } : { value: s };
    }
  }
}

export function checkPart(part: Part, raw: unknown): { data: Item | Item[]; problems: Problems } {
  const problems: Problems = {};
  const one = (value: unknown, at: string): Item => {
    const from = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
    return Object.fromEntries(part.fields.map((f) => {
      const r = checkField(f, Object.hasOwn(from, f.key) ? from[f.key] : undefined);
      if (r.problem) problems[at + f.key] = r.problem;
      return [f.key, r.value];
    }));
  };
  if (part.kind === "single") return { data: one(raw, ""), problems };
  const list = Array.isArray(raw) ? raw : [];
  if (!Array.isArray(raw)) problems[""] = "That didn't arrive in one piece. Please try again.";
  if (list.length > part.max) problems[""] = `At most ${part.max}, please.`;
  return { data: list.slice(0, part.max).map((v, i) => one(v, `${i}.`)), problems };
}
