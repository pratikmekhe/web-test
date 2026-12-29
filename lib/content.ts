// cinematic-web: what the public pages use to show content the client can edit.
//   const faq = await getContent<{ question: string; answer: string }[]>("faq");
// Pages stay as fast as before: the answer is kept, and thrown away the moment the client saves.
import "server-only";
import { unstable_cache } from "next/cache";
import { checkPart, partOf } from "./admin-check";
import { query } from "./admin-db";

export const CONTENT_TAG = "site-content";
const load = unstable_cache(
  async (key: string) => ({ row: (await query<{ data: unknown }>("select data from site_content where key = $1", [key]))[0] ?? null }),
  ["cw-site-content"],
  { tags: [CONTENT_TAG], revalidate: 3600 },
);

/** Nothing saved yet, or no database set up: the defaults from admin-config.ts.
 *  Database down: an error on purpose, so the host keeps serving the last good page instead of old default prices. */
export async function getContent<T>(key: string): Promise<T> {
  const part = partOf(key);
  if (!part) throw new Error(`"${key}" is not in lib/admin-config.ts`);
  if (!process.env.ADMIN_DATABASE_URL) return part.defaults as T;
  const { row } = await load(key);
  return (row ? checkPart(part, row.data).data : part.defaults) as T; // checked again: the config may have changed since
}
