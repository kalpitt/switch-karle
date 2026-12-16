# Overnight notes, 2026-12-15/16 (notes branch only, never merged)

Agent working autonomously while Kalpit sleeps. Hard stop 04:45 UTC.

## Status

- Started 20:26 UTC. Baseline: main at aef5fe7 (#193). Gates pass locally.
- Local e2e: Playwright's Chromium download is blocked here; using the
  preinstalled /opt/pw-browsers build via PLAYWRIGHT_BROWSERS_PATH.
- Reviews: a separate Claude Code session reviews each PR (read only).

## PRs

Merged (each reviewed by a separate read-only Claude session, CI green):
- #195 Interview prompts: "an interview", "an HR round". 20:43 UTC.
- #197 Common questions (FAQ + FAQ JSON-LD + search titles) on notice
  buyout, referral finder, in-hand hike and the laid-off page. Review found
  one blocker (layoff pay left out the part year over six months and the
  240-day rule); fixed before merge. 20:59 UTC.
- #200 This week: 44px tap targets for the action links (360px walk).
  21:17 UTC.
- #199 Hindi share cards: 46 Hindi preview PNGs. 01:27 UTC.
- #201 Profile fixer: "Back after a career break" line for "when can you
  join?" (360px walk, returning-mother persona). 01:27 UTC.
- #202 Bond scanner disclaimer: a named court case shows a principle,
  not a ruling on your letter. ~01:45 UTC.
- #203 "More for:" line on tool pages lists every step page that links
  the tool (moreForDoors), incl. leave encashment and relieving chaser.
  ~01:45 UTC.

Deploys: #195 and #197's deploys failed on a GitHub-side artifact error
("No artifacts named github-pages were found"). #200's deploy at 21:17
UTC succeeded with its smoke test and shipped all three; #201's deploy
(01:28 UTC, includes #199) succeeded with smoke green; the #203 deploy
(run 49695739715, includes #202) succeeded with smoke green. Nothing to
revert.

Open, waiting for Kalpit (rule 15, do not merge without a stranger look or
his go-ahead):
- #196 Applying step: "Every week while you apply" card linking to This
  week. Reviewed, nits fixed, rebased on main.
- #198 New page "From IT services to a product company"
  (/services-to-product/), EN+HI, with EN and HI share cards. Reviewed
  non-blocking, nits fixed, rebased on main.

## 360px persona walk

All 96 sitemap pages at 360px: no sideways scroll. Found and fixed: This
week's 20px links (#200); no honest "when can you join?" line after a
career break (#201). Hindi check at 360px of the career-break line and
the laid-off common questions: reads cleanly, no wrapping problems. Noted, not changed (rule 15 territory): on the home
page the "Laid off or asked to leave?" line sits just below the first
phone screen.

## Found, not fixed

- Hindi share card pill shows a small gap before each danda (font side
  bearing), cosmetic.

## Stopped early

Stopped at ~01:55 UTC: all four priorities are merged or waiting on rule 15.
Idea not started: a fresher "service bond" common-questions block on the bond
scanner. It needs Contract Act s.27/s.74 claims checked against primary
sources, so it is better done in daytime with a review.

## Needs Kalpit

- #196 and #198: rule-15 stranger look, or your go-ahead to merge.
- If deploys fail again with "No artifacts named github-pages", re-run the
  failed run; it was transient tonight.
