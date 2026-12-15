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
  - Its deploy run (49642823220) FAILED inside actions/deploy-pages: "No
    artifacts named github-pages were found" right after a successful
    upload, a GitHub-side flake. Production still serves aef5fe7, so nothing
    is broken. Not re-run by hand (no manual deploys tonight); the next
    merge deploys both.
- #196 Applying step: link to This week under the tools. Reviewed: no
  blocker; wording nits fixed. WAITS: rule 15 (step page change); the
  12-12 waiver covered that release only.
- #197 Common questions on notice buyout, referral finder, in-hand hike and
  the laid-off page (+ search titles, FAQ JSON-LD). In review.

## Found, not yet fixed

- notice-buyout and referral-finder pages carry "These are sample numbers.
  Type over them with your own." in the HTML although tools open empty
  (rule 1). Check whether it is visible.
- Scheduled production smoke on 12-14 failed on a GitHub Pages 503.

## Needs Kalpit

- #196: rule-15 stranger look, or your go-ahead to merge.
