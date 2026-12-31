@AGENTS.md

# Ember Coffee Roasters

Marketing website for Ember Coffee Roasters: small-batch Indian coffee, roasted in Bengaluru and sold online. **Demo brand** - all reviews, numbers and people are invented and labelled as such.

## Brief

Ember Coffee Roasters sells small-batch Indian coffee online to home brewers aged 25 to 40. The site's one goal is to get visitors to send an enquiry or order. It should feel warm, calm and confident, like a good cafe in the morning.

## Hosting

- Target: Vercel
- Build shape: B Node server (Next.js default)
- Form messages stored in: Supabase (`public.leads`, insert-only for the public)

## Admin page

- `/admin` edits coffees, questions, reviews and contact details; `lib/admin-config.ts` says which fields and how long. Everything else stays in code.
- Locked out, or password forgotten: run `node scripts/admin-user.mjs` in this folder and paste the SQL it prints into Supabase. Only locked out: `delete from admin_attempts;`.
- Content lives in Supabase (`site_content`), read with `getContent()`. The defaults in the config are only the starting text: after the first save, change content in `/admin`, not here.
- The Docker build has no database: its pages are made for each visitor (`lib/content.ts`), so Cache Components stay off there. Don't wrap sections in `<Suspense>` for it: that hides them from visitors without JavaScript.
- Files named `*.server.ts(x)` in `app/` are left out of the cPanel (static) build.
- Never store the original of an uploaded photo; never use `dangerouslySetInnerHTML` (one exception: the fixed search data in `app/page.tsx`).

## Pages

| Address | Job in one line |
| --- | --- |
| `/` | Get visitors to send an enquiry or order |
| `/privacy` | Say truthfully what the form keeps; update it when the form, database or host changes |
| any wrong address | `app/not-found.tsx`, with a way back |

A new public page also goes in `scripts/seo-files.mjs` (sitemap) and gets its own title, description and canonical.

## Stack

- Next.js 16 (App Router) + TypeScript, Cache Components on
- Tailwind CSS 4
- GSAP + ScrollTrigger (pinned story), Supabase JS (form)

## Tests

- GitHub runs `.github/workflows/check.yml` at every push: types, lint, build, then the tests in `tests/` on a laptop and in Safari's engine on a phone. Red = repair the site, never delete the test or raise the retries.
- Here: `npm run build`, then `$env:TEST_BROWSER="msedge"; npm test`.
- The tests never send anything real, and GitHub never gets the real database or keys. A page in the sitemap is tested by itself.

## Rules

- On dark bands use cream text, never burnt orange (too faint to read).
- Simple, readable code. One component per file in `components/`.
- Mobile first: every section works at 390px wide.
- Real copy only, never lorem ipsum. Mark anything invented.
- Ask before installing any new package.
- Commit straight to `main`, no branches. Commit after every small thing that works.
- Keys only in `.env.local`; never secret keys in browser code.

## Design

Direction: "Estate Ledger".

### Fonts
- Display: Fraunces, for headings.
- Body: Inter, for everything else.

### Colours
| Role | Hex | Used for |
| --- | --- | --- |
| Background | `#F5EFE6` | Page background (cream) |
| Text | `#1C1714` | Headings and body (near-black) |
| Primary | `#C2410C` | Buttons and key highlights (burnt orange) |
| Accent | `#3B2A20` | Dark bands (espresso) |
| Muted | `#6E6259` | Secondary text |

### Design rules
- Only colours from the palette.
- The same spacing between every section (`py-24 md:py-32`).
- Small rounded corners, the same everywhere (`rounded-md`).
- One accent colour (primary) only for buttons and key highlights.
- Motion: quick (<0.5s), once, respects reduced motion. Cinematic moves allowed: video hero + pinned "From bean to cup" story (its picture is a hand grinder coming apart, played by the scroll). The 3D bean was retired on 2026-12-20 for the roaster photo (code: git history before 2026-12-30).
