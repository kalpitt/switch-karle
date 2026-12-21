#!/usr/bin/env bash
# The one check command. CI (.github/workflows/ci.yml) and the deploy (pages.yml) run it too, so
# what passes here is what they check. Prints one line per step, and the output of a step that fails.
#
#   scripts/check.sh        everything
#   scripts/check.sh fast   all but the browser tests (CI job "check")
#   scripts/check.sh e2e    build and browser tests   (CI job "e2e")
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
WHAT="${1:-all}"
case "$WHAT" in all|fast|e2e) ;; *) echo "Usage: scripts/check.sh [fast|e2e]" >&2; exit 2;; esac

# Cloud sandboxes ship a Chromium that doesn't match the pinned Playwright.
if [ -z "${PW_CHROMIUM_EXECUTABLE:-}" ] && [ -x /opt/pw-browsers/chromium ]; then
  export PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium
fi

LOG="$(mktemp)"; trap 'rm -f "$LOG"' EXIT
step() { # name command...
  local name="$1" start=$SECONDS; shift
  if "$@" > "$LOG" 2>&1; then echo "ok    $name ($((SECONDS - start))s)"
  else echo "FAIL  $name"; cat "$LOG"; exit 1; fi
}

# This repo is public. A home-directory path discloses the macOS username, the machine layout and
# the names of private repos. AGENTS.md carried one for months until 2026-08-29.
private_paths() {
  ! git grep -nE '(^|[[:space:]"'"'"'`(=])/(Users|home)/[A-Za-z0-9._-]+/' -- . ':(exclude)scripts/check.sh'
}

[ -d node_modules ] || step "install" npm ci
if [ "$WHAT" != e2e ]; then
  step "no private machine paths" private_paths
  step "lint" npm run lint
  step "typecheck" npm run typecheck
  step "unit tests" npm test
fi
step "build" npm run build
if [ "$WHAT" != e2e ]; then
  step "check:base" npm run check:base
  step "check:seo" npm run check:seo
  step "check:csp" npm run check:csp
fi
[ "$WHAT" = fast ] || step "browser tests" npm run test:e2e
echo "All checks passed ($WHAT)."
