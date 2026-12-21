---
name: verify
description: How to check a Switch Karle change the way a visitor would. Use after changing a page, a tool or its wording, before opening a pull request.
---

# Verify a change

1. Run `scripts/check.sh`. While working, run only the test file you touched:
   `npm run build && npx playwright test e2e/flows.spec.ts -g "part of the test name"`. In a cloud
   session put `PW_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium` in front.
2. Open the changed page at phone width (390 px) in English and Hindi (`/<slug>/` and
   `/hi/<slug>/`), type into it, and read the result. Use `npm run dev` or a short Playwright
   script, and look at the screenshot.
3. For a tax or money tool, work out one example by hand first, from the official source, and type
   it in. Compare the rupee figure on the page with yours. Add it to `e2e/worked-examples.spec.ts`.
   Use the words on the label to decide what to type: on 20 December 2026 a label asked for taxable
   salary while the sum expected gross, and every engine test still passed.
4. After the merge, wait for the deploy's `smoke` job. `DEPLOY.md` says what to do if it fails.

Traps: two browser suites can't run at once (port 4321). A few tests fail now and then on a busy
machine: re-run the one that failed on its own before you look for a bug.
