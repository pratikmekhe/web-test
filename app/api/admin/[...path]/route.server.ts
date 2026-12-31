// website-studio: the one and only door to everything private. Each request passes the same checks here first,
// so a new feature can't forget them. Only the three routes in OPEN work without signing in.
import { revalidatePath, revalidateTag } from "next/cache";
import { after } from "next/server";
import { canEmail, changePassword, resetPassword, sendReset, signedOutCookie, signIn, signOut, whoIs, type User } from "@/lib/admin-auth";
import { checkPart, partOf } from "@/lib/admin-check";
import { admin } from "@/lib/admin-config";
import { query, together } from "@/lib/admin-db";
import { extras, keepPictures } from "@/lib/admin-extras";
import { CONTENT_TAG } from "@/lib/content";
import { readBody } from "@/lib/request-safety";

type Input = { request: Request; body: Record<string, unknown>; bytes: Buffer; rest: string[]; query: URLSearchParams };
const reply = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
const text = (v: unknown) => (typeof v === "string" ? v : "");

const OPEN: Record<string, (i: Input) => Promise<Response>> = {
  "POST login": async ({ request, body }) => {
    const r = await signIn(request, text(body.email).slice(0, 254), text(body.password));
    if (r === "wait") return reply(429, { ok: false, error: "Too many tries. Please wait up to an hour, or press \"I forgot my password\"." });
    if (r === "busy") return reply(429, { ok: false, error: "The site is busy. Please try again in a moment." });
    if (r === "wrong") return reply(401, { ok: false, error: "That email and password don't match." });
    return reply(200, { ok: true, user: { name: r.user.name, email: r.user.email } }, { "Set-Cookie": r.cookie });
  },
  "POST forgot": async ({ request, body }) => {
    const email = text(body.email).slice(0, 254);
    after(() => sendReset(request, email).catch((e) => console.error("admin: reset", e instanceof Error ? e.message : e)));
    return reply(200, { ok: true, email: canEmail() });
  },
  "POST reset": async ({ request, body }) => {
    const r = await resetPassword(request, text(body.token), text(body.password));
    return "problem" in r ? reply(422, { ok: false, error: r.problem }) : reply(200, { ok: true }, { "Set-Cookie": r.cookie });
  },
};

const PRIVATE: Record<string, (i: Input, user: User) => Promise<Response>> = {
  "GET me": async (_, user) => reply(200, { ok: true, user: { name: user.name, email: user.email }, extras: Object.keys(extras) }),
  "POST logout": async ({ request }) => {
    await signOut(request);
    return reply(200, { ok: true }, { "Set-Cookie": signedOutCookie() });
  },
  "POST password": async ({ request, body }, user) => {
    const problem = await changePassword(request, user, text(body.old), text(body.next));
    return problem ? reply(422, { ok: false, error: problem }) : reply(200, { ok: true });
  },
  "GET content": async () => {
    const rows = await query<{ key: string; data: unknown; version: number; updated_at: Date; updated_by: string }>("select key, data, version, updated_at, updated_by from site_content");
    return reply(200, {
      ok: true,
      parts: Object.fromEntries(admin.parts.map((p) => {
        const row = rows.find((r) => r.key === p.key);
        return [p.key, row ? { data: checkPart(p, row.data).data, version: row.version, at: row.updated_at, by: row.updated_by } : { data: p.defaults, version: 0, at: null, by: "" }];
      })),
    });
  },
  "PUT content": async ({ body, rest }, user) => {
    const part = partOf(rest[0] ?? "");
    if (!part) return reply(404, { ok: false, error: "Unknown part." });
    const { data, problems } = checkPart(part, body.data);
    if (Object.keys(problems).length) return reply(422, { ok: false, error: "Please check the marked fields.", problems });
    const version = Number(body.version);
    const json = JSON.stringify(data);
    const saved = await together(async (c) => {
      await c.query("select pg_advisory_xact_lock(hashtextextended($1, 4))", [part.key]);
      const { rows } = await c.query("select data, version, updated_at, updated_by from site_content where key = $1", [part.key]);
      if ((rows[0]?.version ?? 0) !== version) return null; // somebody else saved in the meantime
      const old = rows[0] ?? { data: part.defaults, updated_at: new Date(0), updated_by: "The original site" };
      await c.query("insert into site_content_history (key, data, saved_at, saved_by) values ($1, $2, $3, $4)", [part.key, JSON.stringify(old.data), old.updated_at, old.updated_by]);
      await c.query("delete from site_content_history where key = $1 and id not in (select id from site_content_history where key = $1 order by id desc limit 30)", [part.key]);
      const { rows: now } = await c.query(
        `insert into site_content (key, data, version, updated_by) values ($1, $2, 1, $3)
         on conflict (key) do update set data = excluded.data, version = site_content.version + 1, updated_at = now(), updated_by = excluded.updated_by
         returning version, updated_at`, [part.key, json, user.name]);
      return now[0] as { version: number; updated_at: Date };
    });
    if (!saved) return reply(409, { ok: false, error: "Someone else saved this part while you were editing. Copy anything you need, then reload the page." });
    revalidateTag(CONTENT_TAG, { expire: 0 });
    revalidatePath("/", "layout");
    return reply(200, { ok: true, data, version: saved.version, at: saved.updated_at, by: user.name });
  },
  "GET history": async ({ rest }) => {
    const part = partOf(rest[0] ?? "");
    if (!part) return reply(404, { ok: false, error: "Unknown part." });
    const rows = await query<{ id: string; data: unknown; saved_at: Date; saved_by: string }>("select id, data, saved_at, saved_by from site_content_history where key = $1 order by id desc", [part.key]);
    return reply(200, { ok: true, history: rows.map((r) => ({ id: r.id, data: checkPart(part, r.data).data, at: r.saved_at, by: r.saved_by })) });
  },
  "POST media": async ({ bytes }) => {
    const [{ n }] = await query<{ n: number }>("select count(*)::int as n from site_media");
    if (n >= 1000) return reply(409, { ok: false, error: "The picture store is full. Please contact your web designer." });
    try {
      // The page never sends more than 2400 x 2400. Read and written again from scratch: only real photos get through, and hidden data such as the GPS place is gone.
      const sharp = (await import("sharp")).default;
      const image = sharp(bytes, { limitInputPixels: 8_000_000, failOn: "error" });
      const { format } = await image.metadata();
      if (!["jpeg", "png", "webp", "avif", "heif"].includes(format ?? "")) throw new Error("format");
      const { data, info } = await image.rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
      const [row] = await query<{ id: string }>("insert into site_media (bytes, width, height) values ($1, $2, $3) returning id", [data, info.width, info.height]);
      // Pictures nobody has used for 60 days, not even in the history, are cleared away.
      after(() => query(`delete from site_media m where created_at < now() - interval '60 days'
        and not exists (select from site_content where data::text like '%' || m.id || '%')
        and not exists (select from site_content_history where data::text like '%' || m.id || '%')${keepPictures.map((q) => ` and not exists (${q})`).join("")}`).catch((e) => console.error("admin: clearing pictures", e.message)));
      return reply(200, { ok: true, src: `/api/media/${row.id}`, width: info.width, height: info.height });
    } catch (err) {
      console.error("admin: picture refused", err instanceof Error ? err.message : err);
      return reply(422, { ok: false, error: "That file couldn't be used. Please choose a photo (JPG, PNG or WebP)." });
    }
  },
  "GET enquiries": async ({ query: q }) => {
    if (!admin.enquiries) return reply(404, { ok: false });
    const page = Math.min(1000, Math.max(0, Math.floor(Number(q.get("page")) || 0)));
    const rows = await query("select id::text, name, email, message, created_at as at from leads order by created_at desc, id limit 26 offset $1", [page * 25]);
    return reply(200, { ok: true, enquiries: rows.slice(0, 25), more: rows.length > 25 });
  },
};

async function handle(request: Request, ctx: { params: Promise<{ path: string[] }> }): Promise<Response> {
  if (!process.env.ADMIN_DATABASE_URL) {
    console.error("admin: ADMIN_DATABASE_URL is not set");
    return reply(503, { ok: false, error: "The admin page isn't set up yet." });
  }
  const [name, ...rest] = (await ctx.params).path;
  const route = `${request.method} ${name}`;
  // Another website can't add this header, so it can't act through a signed-in person's browser.
  const site = request.headers.get("sec-fetch-site");
  if (request.method !== "GET" && (request.headers.get("x-admin") !== "1" || (site && site !== "same-origin"))) return reply(403, { ok: false, error: "Not allowed." });

  try {
    const open = Object.hasOwn(OPEN, route) ? OPEN[route] : null;
    const user = open ? null : await whoIs(request);
    if (!open && !user) return reply(401, { ok: false, error: "Please sign in." });

    let body: Record<string, unknown> = {};
    let bytes = Buffer.alloc(0) as Buffer;
    if (request.method !== "GET") {
      const read = await readBody(request, open ? 4_000 : name === "media" ? 4_400_000 : 400_000);
      if (!read) return reply(413, { ok: false, error: "That's too big." });
      bytes = read;
      if (name !== "media" && bytes.length) {
        try {
          const j: unknown = JSON.parse(bytes.toString("utf8"));
          if (!j || typeof j !== "object" || Array.isArray(j)) throw new Error("not an object");
          body = j as Record<string, unknown>;
        } catch { return reply(400, { ok: false, error: "That didn't arrive in one piece. Please try again." }); }
      }
    }
    // Asked again, now that everything has arrived: a request can be held open for minutes, and somebody who was switched off
    // meanwhile must not finish it.
    const now = open || request.method === "GET" ? user : await whoIs(request);
    if (!open && !now) return reply(401, { ok: false, error: "Please sign in." });
    const input: Input = { request, body, bytes, rest, query: new URL(request.url).searchParams };
    if (open) return await open(input);
    if (Object.hasOwn(PRIVATE, route)) return await PRIVATE[route](input, now!);
    if (Object.hasOwn(extras, route)) { const r = await extras[route]({ user: now!, query: input.query, body }); return reply(r.status, r.body); }
    return reply(404, { ok: false, error: "Not found." });
  } catch (err) {
    console.error(`admin: ${route}`, err instanceof Error ? err.message : err);
    return reply(500, { ok: false, error: "Something went wrong on our side. Nothing was saved. Please try again." });
  }
}

export { handle as GET, handle as POST, handle as PUT };
