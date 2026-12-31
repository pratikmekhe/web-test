// What would cost Ember customers if it broke. Nothing is really sent: the tests answer in place of the database.
import { expect, test, type Page } from "@playwright/test";

/** Nothing may leave this computer, whatever the settings say. What the form would have saved comes back as a list. */
async function catchMessages(page: Page, status: number) {
  const sent: unknown[] = [];
  await page.route((url) => !["localhost", "127.0.0.1"].includes(url.hostname) && url.protocol.startsWith("http"), (r) => r.abort());
  await page.route("**/rest/v1/leads*", (r) => {
    sent.push(r.request().postDataJSON());
    return r.fulfill({ status, headers: { "access-control-allow-origin": "*" }, json: status < 300 ? null : { message: "planned failure" } });
  });
  return sent;
}
async function openForm(page: Page) {
  await page.goto("/#contact");
  await page.waitForTimeout(3500); // on purpose: the form takes anything sent in the first 2.5 seconds for a robot
  return { send: page.getByRole("button", { name: "Send enquiry" }), name: page.getByLabel("Name", { exact: true }), email: page.getByLabel("Email"), message: page.getByLabel("Message") };
}

test("an enquiry is checked, sent once and thanked for", async ({ page }) => {
  const sent = await catchMessages(page, 201), form = await openForm(page);
  await form.send.click();
  await expect(page.getByText("Please tell us your name.")).toBeVisible();
  expect(sent, "an empty form is not sent").toHaveLength(0);
  await form.name.fill("Test Person");
  await form.email.fill("test@example.com");
  await form.message.fill("This is a test.");
  await form.send.click();
  await expect(page.getByText(/thank you/i)).toBeVisible();
  expect(sent).toEqual([{ name: "Test Person", email: "test@example.com", message: "This is a test." }]);
});

test("when sending fails, the text stays and the visitor is told", async ({ page }) => {
  await catchMessages(page, 500);
  const form = await openForm(page);
  await form.name.fill("Test Person");
  await form.email.fill("test@example.com");
  await form.message.fill("Please keep me.");
  await form.send.click();
  await expect(page.getByText("That didn't send.")).toBeVisible();
  await expect(form.message).toHaveValue("Please keep me.");
});

test("a filled robot trap never swallows a real message", async ({ page }) => {
  const sent = await catchMessages(page, 201), form = await openForm(page);
  await form.name.fill("Test Person");
  await form.email.fill("test@example.com");
  await form.message.fill("Autofill was here.");
  await page.locator('[name="leave_blank"]').evaluate((el: HTMLInputElement) => { el.value = "Some Company"; }); // what autofill does
  await form.send.click();
  await expect(page.getByText("Nothing is sent yet.")).toBeVisible();
  await expect(page.getByText(/thank you/i)).toHaveCount(0);
  expect(sent).toHaveLength(0);
  await form.send.click();
  await expect(page.getByText(/thank you/i)).toBeVisible();
  expect(sent).toHaveLength(1);
});

test("every coffee shows a price or says it is sold out", async ({ page }) => {
  await page.goto("/");
  const coffees = page.locator("#coffees li");
  expect(await coffees.count()).toBeGreaterThan(0);
  for (const coffee of await coffees.all()) await expect(coffee).toContainText(/₹[1-9][\d,]*|Sold out/);
});

test("links that jump to a part of the page have somewhere to go", async ({ page }) => {
  await page.goto("/");
  const lost = await page.evaluate(() => [...document.querySelectorAll<HTMLAnchorElement>('a[href*="#"]')]
    .filter((a) => a.origin === location.origin && a.pathname === "/" && !document.getElementById(a.hash.slice(1))).map((a) => a.hash));
  expect(lost).toEqual([]);
});

test("strangers get nothing from the admin page", async ({ request }) => {
  for (const what of ["content", "enquiries"]) {
    const res = await request.get(`/api/admin/${what}`);
    expect(res.status(), what).toBeGreaterThanOrEqual(400); // "please sign in", or "not set up" where there is no database
    expect(Object.keys(await res.json()).sort(), what).toEqual(["error", "ok"]);
  }
  const page = await request.get("/admin");
  expect(page.headers()["x-frame-options"]).toBe("DENY");
  expect(page.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
});
