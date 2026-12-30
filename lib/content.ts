// cinematic-web: what the public pages use to show content the client can edit.
//   const faq = await getContent<{ question: string; answer: string }[]>("faq");
// Pages stay as fast as before: the answer is kept, and thrown away the moment the client saves.
import "server-only";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { checkPart, partOf } from "./admin-check";
import { query } from "./admin-db";

export const CONTENT_TAG = "site-content";
const load = unstable_cache(
  async (key: string) => ({ row: (await query<{ data: unknown }>("select data from site_content where key = $1", [key]))[0] ?? null }),
  ["cw-site-content"],
  { tags: [CONTENT_TAG], revalidate: 3600 },
);

// The setting is missing, but may come later: look again after a minute.
const lookAgain = unstable_cache(async () => true, ["cw-site-content-later"], { revalidate: 60 });
let told = false;

/** Nothing saved yet, or no database set up: the defaults from admin-config.ts.
 *  Database down: an error on purpose, so the host keeps serving the last good page instead of old default prices. */
export async function getContent<T>(key: string): Promise<T> {
  const part = partOf(key);
  if (!part) throw new Error(`"${key}" is not in lib/admin-config.ts`);
  if (!process.env.ADMIN_DATABASE_URL) {
    if (!told) console.warn("content: ADMIN_DATABASE_URL is not set. While building that is fine; on the running site it means the defaults are shown.");
    told = true;
    // Docker: built without the setting, which comes at the start. Made for each visitor, so old defaults are never stored.
    if (process.env.BUILD_TARGET === "standalone") await connection();
    // Plain files never get it, and on Vercel a new setting always means a new build. Anywhere else it may come later.
    else if (process.env.BUILD_TARGET !== "static" && !process.env.VERCEL) await lookAgain();
    return part.defaults as T;
  }
  const { row } = await load(key);
  return (row ? checkPart(part, row.data).data : part.defaults) as T; // checked again: the config may have changed since
}
