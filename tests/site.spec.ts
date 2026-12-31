// website-studio: every page in sitemap.xml opens and works. New pages are tested by themselves.
import { expect, test, type Page } from "@playwright/test";

const PRIVATE: string[] = [];          // pages that need a sign-in: ["/account", "/admin"]
const IGNORE = [/challenges\.cloudflare\.com/]; // messages of other companies' scripts that aren't our fault

/** The sitemap names the real domain; we want the same pages on the address under test. */
async function pages(page: Page, baseURL: string): Promise<string[]> {
  const res = await page.request.get("/sitemap.xml");
  expect(res.status(), "sitemap.xml").toBe(200);
  const list = [...(await res.text()).matchAll(/<loc>\s*([^<\s]+)/g)].map((m) => new URL(m[1].replaceAll("&amp;", "&")).pathname);
  expect(list.length, "pages in sitemap.xml").toBeGreaterThan(0);
  return [...new Set(list)].map((p) => new URL(p, baseURL).pathname);
}

test("every page opens, has one heading and a title, fits the screen, has no errors", async ({ page, baseURL }) => {
  test.setTimeout(240_000);
  let wrong: string[] = [];
  const note = (s: string) => { if (!IGNORE.some((r) => r.test(s))) wrong.push(s); };
  page.on("pageerror", (e) => note(`script error: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") note(`console: ${m.text()} ${m.location().url}`); });
  page.on("response", (r) => { if (r.status() >= 400 && new URL(r.url()).origin === new URL(baseURL!).origin) note(`${r.status()}: ${r.url()}`); });
  const titles = new Map<string, string>();
  for (const path of await pages(page, baseURL!)) {
    await test.step(path, async () => {
      wrong = [];
      const res = await page.goto(path, { waitUntil: "load" });
      expect.soft(res?.status(), `${path} answers`).toBe(200);
      await page.waitForTimeout(300); // errors that come just after the page is ready
      expect.soft(await page.locator("h1").count(), `${path}: number of main headings (h1)`).toBe(1);
      const title = await page.title();
      expect.soft(title.trim(), `${path}: title`).not.toBe("");
      expect.soft(titles.get(title), `${path} has the same title as another page`).toBeUndefined();
      titles.set(title, path);
      const [wide, screen] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect.soft(wide, `${path} scrolls sideways`).toBeLessThanOrEqual(screen + 1);
      expect.soft(wrong, `${path}: errors`).toEqual([]);
    });
  }
});

test("no link inside the site is broken", async ({ page, baseURL }, info) => {
  test.skip(info.project.name !== "laptop", "once is enough");
  test.setTimeout(240_000);
  const from = new Map<string, string>();
  for (const path of await pages(page, baseURL!)) {
    const html = await (await page.request.get(path)).text();
    for (const [, href] of html.replace(/<script[\s\S]*?<\/script>/gi, "").matchAll(/<a\s[^>]*?href="([^"]+)"/gi)) {
      let url: URL; try { url = new URL(href.replaceAll("&amp;", "&"), new URL(path, baseURL)); } catch { continue; }
      if (url.origin === new URL(baseURL!).origin && !from.has(url.pathname)) from.set(url.pathname, path);
    }
  }
  const broken: string[] = [], all = [...from];
  for (let i = 0; i < all.length; i += 8) await Promise.all(all.slice(i, i + 8).map(async ([to, on]) => { const s = (await page.request.get(to)).status(); if (s >= 400) broken.push(`${to} (${s}), linked on ${on}`); }));
  expect(broken).toEqual([]);
});

test("an address that doesn't exist says 404", async ({ page }) => {
  expect((await page.goto("/this-page-does-not-exist"))?.status()).toBe(404);
});

for (const path of PRIVATE) {
  test(`${path} is closed to strangers`, async ({ page }) => {
    const res = await page.request.get(path, { maxRedirects: 0 });
    expect(res.status(), "sent to sign-in, or refused").toBeGreaterThanOrEqual(300);
  });
}
