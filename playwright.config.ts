// website-studio: tests that run before every update goes live.
//   npm test                                  builds nothing: run `npm run build` first; starts the site itself on port 3100
//   SITE=https://preview.example.com npm test  the same tests on an address that already runs
//   TEST_BROWSER=msedge npm test              uses the Edge (or "chrome") that is already on this computer, laptop tests only
import { defineConfig, devices } from "@playwright/test";

const site = process.env.SITE, channel = process.env.TEST_BROWSER;
const files = false; // true for a static export (output: "export"): serves the folder out/

export default defineConfig({
  testDir: "./tests",
  timeout: 90_000,
  retries: process.env.CI ? 1 : 0, // a test that needs its retry is reported as "flaky": repair it, don't ignore it
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: site ?? "http://localhost:3100", trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "laptop", use: { ...devices["Desktop Chrome"], channel } },
    ...(channel ? [] : [{ name: "phone", use: { ...devices["iPhone 14"] } }]), // Safari's engine
  ],
  webServer: site ? undefined : { command: files ? "node tests/serve.mjs out 3100" : "npx next start -p 3100", url: "http://localhost:3100", reuseExistingServer: !process.env.CI, timeout: 60_000 },
});
