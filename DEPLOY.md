# Deploying Switch Karle

> **Canonical URL: https://switchkarle.fyi/** (GitHub Pages, custom domain,
> since 2026-10-31; behind Cloudflare since 2026-11-13).

## How a deploy happens

Merging to `main` deploys. `.github/workflows/pages.yml` ("Deploy to GitHub
Pages (switchkarle.fyi)") runs on every push to `main`: it runs
`scripts/check.sh fast` (every check from `ci.yml` except the browser tests),
uploads `dist/` and deploys it. Then its
`smoke` job opens the live site (see below). It can also be started by hand:
Actions → "Deploy to GitHub Pages (switchkarle.fyi)" → Run workflow.

The app is a static site: `npm run build` → everything in `dist/`. No server,
no environment variables, no secrets.

Settings that make this work (already done):
1. The repo is public (required for free-plan Pages).
2. Settings → Pages → Source: **GitHub Actions**; Custom domain:
   `switchkarle.fyi`, Enforce HTTPS on.
3. DNS for `switchkarle.fyi` is on Cloudflare, proxied (orange cloud) since
   2026-11-13: the apex A records point at GitHub Pages, `www` is a CNAME to
   `kalpitt.github.io`, and every page request passes through Cloudflare on
   its way to GitHub. Cloudflare settings that must stay as they are:
   - SSL mode **Full** (not Flexible: that loops on redirects).
   - **Always Use HTTPS** on.
   - Browser Cache TTL **Respect Existing Headers**, so a deploy is not hidden
     behind a four-hour cache.
   - A cache rule for paths starting `/_astro/` (field URI Path): browser TTL
     one year, overriding the origin. Those file names change whenever their
     content does. Edge TTL follows the origin's cache-control header, with
     Cloudflare's default when there is none, so an error answer for a file
     missing during a deploy is not kept at the edge for a year.
   - **Off, and they stay off:** Web Analytics (it adds a script to every
     page; `AGENTS.md` rule 5 and `PRIVACY.md` rule out analytics), Rocket
     Loader, Zaraz, Email Address Obfuscation. Each one injects a script the
     site's Content Security Policy blocks, and a blocked script is a console
     error, which fails the smoke test on every page.
   To take Cloudflare out of the path, switch the five DNS records back to
   "DNS only"; that takes effect within minutes.

`site.config.mjs` holds `SITE = 'https://switchkarle.fyi'` and `BASE = '/'`.
`astro.config.mjs` and `scripts/check-base-build.mjs` both read it.

## Knowing when production breaks

`scripts/smoke-prod.mjs` opens the live site in a fresh headless browser and
fails if any of these is wrong:

- `robots.txt`, `sitemap.xml` and the manifest return 200; a missing page
  returns 404.
- Every page in the live sitemap (both languages) returns 200, hydrates with
  no page error and no console error (a blocked style or script is a console
  error), and has an `<h1>`.
- The home page shows five step cards; the first leads to its step page, whose
  "Start" opens `/resign-date/`, where the three questions lead to the dates
  screen ("See my options", then a heading with the earliest safe day and
  "Choose <date>" buttons); the
  Decoder, once a CTC of 24 is typed into "Total CTC" (it opens on that
  question since 2026-12-03), shows a ₹ figure and its bar is not drawn 100%
  full. When a button's
  words change, change them in `scripts/smoke-prod.mjs` in the same pull
  request, or the smoke job fails after the deploy.
- The service worker installs and activates, and `/gratuity/`, never opened
  before, still loads with the network off.

It runs twice over:

- **After every deploy**, as the `smoke` job in `pages.yml`. If it fails,
  GitHub emails whoever pushed to `main` (the person who merged).
- **Every day at 09:00 IST**, from `.github/workflows/smoke.yml`, so a
  certificate, DNS or GitHub Pages problem shows up even when nothing was
  merged. When a scheduled run fails, GitHub emails the person who last
  changed that workflow's `cron` line, which is whoever merged it.

For the email to arrive, GitHub → Settings → Notifications → Actions must have
email on for failed workflows (the default). GitHub pauses scheduled workflows
after 60 days with no repository activity and says so on the Actions tab;
re-enable it there.

The smoke test sends ordinary page requests from an empty browser. No user
data exists in it and nothing is posted anywhere. Run it yourself with
`node scripts/smoke-prod.mjs` (or pass another origin, such as a local
server, as the first argument).

## Rollback

If a deploy breaks the site:

- **Fastest (about 3 minutes):** Actions → "Deploy to GitHub Pages
  (switchkarle.fyi)" → open the last green run *before* the bad one → "Re-run
  all jobs". A re-run builds the commit that run was for, so the old version
  goes live again. `main` still holds the bad change, so do the next step too.
- **Permanent:** open the merged pull request on GitHub → "Revert" → merge the
  revert pull request. That deploys `main` without the change.

Visitors pick up a rollback the same way they pick up any deploy: on their
next visit the page says "A new version is ready. Reload".

## When the deploy step fails without a code fault

`deploy-pages` sometimes failed with "No artifacts named github-pages were
found", even though the build passed: on 2026-12-18 it asked 0.6 s after the
upload finalized, before the run's artifact list showed it. Since 2026-12-19
the "Wait until the artifact is listed" step polls that list for up to 2
minutes before deploying. If the deploy still fails this way, start a new run:
Actions → "Deploy to GitHub Pages (switchkarle.fyi)" → "Run workflow" on
`main`, or `gh workflow run pages.yml --ref main`. Do not use "Re-run failed
jobs" for this. A re-run inside the same run uploads a second `github-pages`
artifact, and `deploy-pages` then fails with "Multiple artifacts named
github-pages".

## Notes

- The service worker is Workbox `generateSW` (precache-all HTML, **no** SPA
  navigateFallback). Offline reload of `/decoder/` must render the decoder,
  never the home page. `@vite-pwa/astro` defaults the fallback to `base` if
  `navigateFallback: undefined` is ever dropped; `check:base` fails if `sw.js`
  or its Workbox runtime carries a navigation fallback, so that cannot land
  silently. It also fails if a page, an icon or a font is not precached, or if
  any precached URL has no file in `dist/`: one such URL (`404/`) stopped the
  service worker installing at all until 2026-10-31.
- After a deploy, a returning visitor's service worker updates in the
  background and the page shows "A new version is ready. Reload" rather than
  reloading itself.
- Analytics: none, by design (`PRIVACY.md`). GitHub repo Insights → Traffic
  counts visits to the repository on github.com, not visits to the site.
  Cloudflare's dashboard shows request counts for the zone from its own edge
  logs; that needs no script on the page and is not Web Analytics.
- The old address `kalpit.me/switch-karle/` now answers with a 301 to
  `https://switchkarle.fyi/`. GitHub does this by itself once a repo has a
  custom domain; nothing in this repo sets it up. Saved data does not move
  with it: browser storage belongs to an origin, so someone who used the old
  address starts empty here unless they bring a backup file (footer → "Back up
  or restore").
- The Cloudflare Pages project `chhalaang.tiwari-kalpit.workers.dev`, a mirror
  from before the cutover, returned 404 on 2026-10-31. It is not a fallback.
  Whether to delete it is Kalpit's call.
