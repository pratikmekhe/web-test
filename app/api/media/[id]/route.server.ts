// cinematic-web: shows an uploaded picture. Public, like any picture on the site. A picture never changes, so it is kept for a year.
import { query } from "@/lib/admin-db";

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) return new Response("Not found", { status: 404 });
  try {
    const [row] = await query<{ bytes: Buffer }>("select bytes from site_media where id = $1", [id]);
    if (!row) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(row.bytes), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox" },
    });
  } catch (err) {
    console.error("media:", err instanceof Error ? err.message : err);
    return new Response("Unavailable", { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
