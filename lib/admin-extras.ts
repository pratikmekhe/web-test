// cinematic-web: more admin pages can plug in here (see templates/admin/bookings and templates/admin/shop).
// Every handler runs only after the sign-in check in app/api/admin/[...path]/route.ts.
import "server-only";
import type { User } from "./admin-auth";

export type Extra = (input: { user: User; query: URLSearchParams; body: Record<string, unknown> }) => Promise<{ status: number; body: unknown }>;
/** Other places that use uploaded pictures, so they are never cleared away. "m" is the picture. */
export const keepPictures: string[] = [];
export const extras: Record<string, Extra> = {}; // "GET bookings": async ({ query }) => ({ status: 200, body: { ok: true } })
