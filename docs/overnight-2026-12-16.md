# Overnight notes, 2026-12-15/16 (notes branch only, never merged)

Agent working autonomously while Kalpit sleeps. Hard stop 04:45 UTC.

## Status

- Started 20:26 UTC. Baseline: main at aef5fe7 (#193). Gates pass locally.
- Local e2e: Playwright's Chromium download is blocked here; using the
  preinstalled /opt/pw-browsers build via PLAYWRIGHT_BROWSERS_PATH.
- Reviews: a separate Claude Code session reviews each PR (read only).

## PRs

- #195 Interview prompts: "an interview", "an HR round". Reviewed, no
  findings. MERGED 20:43 UTC.
- #197 Common questions (FAQ sections + FAQ JSON-LD + search titles) on
  notice buyout, referral finder, in-hand hike and the laid-off page.
  Review found one blocker (layoff pay copy left out the part-year over six
  months and the 240-day rule); fixed, re-reviewed non-blocking. MERGED
  20:59 UTC.
- #196 Applying step: "Every week while you apply" card linking to This
  week. Reviewed, nits fixed. WAITS for rule 15 (step page change).
- #198 New page "From IT services to a product company"
  (/services-to-product/). WAITS for rule 15 (new tool name, /tools/ row).
  Not yet reviewed.
- #199 Hindi share cards: 46 Hindi preview PNGs, one per Hindi tool/step
  page. Reviewed non-blocking; nit fixed. NOT MERGED: deploys are failing
  (below), so I stopped merging.

## Deploys are failing (needs Kalpit)

Both deploys tonight (#195 at 20:43, #197 at 20:59 UTC) failed in
actions/deploy-pages@v5: "No artifacts named github-pages were found",
although upload-pages-artifact@v5 had uploaded it (the run lists the
artifact, 6.9 MB). Same workflow deployed fine on 12-12. Looks GitHub-side.
Production still serves aef5fe7 (#193), so nothing live is broken, but
main is two merges ahead of the site. I did not re-run (no manual deploys
tonight) and did not touch the workflow (Kalpit's). Recommendation: re-run
the latest failed "Deploy to GitHub Pages" run in the morning; if it fails
again, check githubstatus.com or pin deploy-pages to the previous version.
I can't reach switchkarle.fyi from here to smoke-test.

## Found, not yet fixed

- notice-buyout and referral-finder pages carry "These are sample numbers.
  Type over them with your own." in the HTML although tools open empty.
- Hindi share card pill shows a small gap before each danda (font
  side bearing), cosmetic.

## Needs Kalpit

- The deploy failure above.
- #196 and #198: rule-15 stranger look, or your go-ahead to merge.
- #199: merge once deploys work again (reviewed, CI green).
