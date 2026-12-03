# Switch Karle

**Everything about an Indian job switch except finding the job.**

From "I'm done here" — before you have applied anywhere — through the offer, the
resignation, ninety days of notice, and surviving the first three months at the
new place.

**Live: [switchkarle.fyi](https://switchkarle.fyi/)**

Free and open source. Every number runs in your browser, and nothing is uploaded, except by the one tool that says so: the profile fixer sends resume text, with contact details taken out, to our own server for one AI answer and keeps nothing. No
accounts, no analytics.

You find openings on Naukri or LinkedIn. We do not do job listings, resume builders, ATS
scoring or interview banks, and we are not going to — see [PRODUCT.md](PRODUCT.md)
for what that decision is and why.

[![CI](https://github.com/kalpitt/switch-karle/actions/workflows/ci.yml/badge.svg)](https://github.com/kalpitt/switch-karle/actions/workflows/ci.yml)

## Pages

The home page (`/`) is the dated plan: three questions, the dates they produce,
a resign date to pick, and a calendar file to keep. `/tools/` lists every tool
by stage of the switch. `/sources/` lists every law and notification a number
rests on; `/about/`, `/privacy/` and `/terms/` are what they say.

| URL | What it answers |
| --- | --- |
| `/decoder/` | What does this CTC actually pay in-hand, and which red flags are in the offer? |
| `/offer-comparison/` | Which of these 2–3 offers puts more in the bank once stuffing and paper ESOP are stripped? |
| `/real-hike/` | How much of this CTC hike actually shows up in-hand? |
| `/variable-reality/` | What is monthly in-hand if variable pays 0, 50 or 100%? |
| `/bonus-clawback/` | If I leave before the clawback window, do I repay more than I kept? |
| `/esop-reality/` | What does exercising this grant cost, and what tax hits at my slab? |
| `/relocation/` | Does this CTC move in-hand when I change city? |
| `/fake-offer/` | Does this letter look like a job scam? |
| `/notice-buyout/` | What does unserved notice cost to buy out or recover? |
| `/gratuity/` | Am I eligible, how much, and which date flips me over the line? |
| `/leave-encashment/` | On a resignation, is this leave balance taxable? |
| `/fnf-checker/` | Does this full-and-final sheet add up, or do I owe them? |
| `/form16-shock/` | Two Form-16s this year — what extra tax is waiting? |
| `/resignation-letter/` | What does the resignation letter say, and what is my last working day? |
| `/what-to-say/#manager-script` | What do I actually say when I resign in person? |
| `/what-to-say/#expected-ctc` | How do I answer expected CTC without boxing myself in? |
| `/what-to-say/#early-release` | How do I ask to leave before notice ends? |
| `/what-to-say/#buyout-ask` | How do I ask HR what the buyout number is? |
| `/what-to-say/#decline-accepted` | How do I withdraw an acceptance cleanly? |
| `/what-to-say/#counter-offer-reply` | How do I close a counter-offer in writing? |
| `/what-to-say/#recruiter-followup` | How do I nudge a recruiter once? |
| `/counter-offer/` | Is this counter actually better than the outside offer? |
| `/handover-doc/` | What do I leave behind so the work does not fall over? |
| `/joining-checklist/` | Starting a new job: what do I do this week, and what do I email old HR? |
| `/relieving-chaser/` | What do I send on day 7, 14 and 30 if relieving has not come? |
| `/epf-transfer/` | Should I transfer PF (Form 13) or withdraw, and why is the claim stuck? |
| `/bgv-prep/` | What will background verification see, and what should I pack? |
| `/insurance-gap/` | How many days am I uncovered between jobs? |
| `/tax-declaration/` | What do I tell the new employer about regime, HRA proofs, and Form 16? |
| `/notice-tracker/` | What is my last working day, and what is left on the exit checklist? |
| `/bond-scanner/` | Does this clause look like a training-bond / liquidated-damages trap? |
| `/redactor/` | Can I share a payslip with identifiers stripped? |
| `/clause-library/` | What does this common offer clause actually mean? |
| `/offer-goes-cold/` | What do I do when the new company goes quiet during my notice period? |
| `/tracker/` | Where is each application, and what's the next action? |
| `/prompts/` | What do I paste into my own AI so it sees this offer and this hunt? |

Every English URL has a Hindi twin at `/hi/<same-slug>/`. Language follows the URL.

## Privacy is a promise, not an architecture

- **Client-side, with one named exception.** No accounts, no analytics. Your offer never leaves this device. The profile fixer is the only tool that sends anything: resume text, contact details removed first, to a Worker in our own Cloudflare account that keeps nothing (`PRIVACY.md`).
- **No AI calls.** Bring your own AI: the app generates prompts you paste into ChatGPT/Claude/Gemini.
- Data lives in `localStorage` under `switchkarle.<tool>.v<N>`, and one backup file you can download and restore from the footer ("Back up or restore"), made and kept on your device.

The engineering rule behind these promises, and what it would take to change one, is in [PRIVACY.md](PRIVACY.md).

## Tax engine

Pure TypeScript, golden-tested against hand-computed cases (`src/engine/engine.test.ts`). FY 2026-27:

- New regime: slabs ₹0–4L nil → 30% above ₹24L; ₹75,000 standard deduction; rebate (zero tax to ₹12L taxable) with marginal relief; surcharge tiers; 4% cess.
- Old regime: ₹50,000 standard deduction, HRA exemption, 80C/80D, professional-tax deduction.
- EPF 12% of basic (statutory-ceiling option), gratuity accrual 4.81%, state professional tax (approximate).

**Estimates, not tax or legal advice.** Every statutory answer names its source and the date it was checked, and `/sources/` lists them all. AI agents check each constant against the primary text (Act, Rules, notification or judgment); no human chartered accountant signs them off. A point the law leaves open, or whose primary document could not be opened, says so on screen.

How the repo is put together: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Develop

```bash
npm install
npm run dev          # Astro dev server
npm test             # unit tests
npm run new-tool     # node scripts/new-tool.mjs <slug>
```

The full list of checks that must pass before a pull request is in
[AGENTS.md](AGENTS.md#commands). How deploys work: [DEPLOY.md](DEPLOY.md).

MIT licensed. Built by a job-switcher, for job-switchers.
