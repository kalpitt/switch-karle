# DECISIONS — Switch Karle

What was decided, when, and why. Newest first. Append, never rewrite: a reversed
decision keeps its entry and gains a reversal note, because knowing something was
tried and abandoned is worth more than a tidy list.

This is a **record**, not direction. Direction lives in `PRODUCT.md` (what this
is) and `ROADMAP.md` (what is next), both owned by Kalpit. If this file and the
code disagree, believe the code and fix this file.

---

## 2026-12-26 — Far fewer automatic tests

- Kalpit asked for about 80% fewer CI tests across all projects.
- A test stays when it protects a rupee figure, a legal date, saved data,
  privacy, or a page opening at all. Wording, layout and variations go.
- Each page opens once in the browser tests, on a phone screen with a later
  date. It was four times.
- Add a test for a bug you fix or a new money figure, not for each variation.

## 2026-12-23 — One home for how the site looks

**Asked by Kalpit** (2026-12-23, in chat): a robust design file for every
product, learning from the big public design guides but with our own rules. Here
it is `DESIGN.md` at the root, added to the "One home per fact" table. It writes
down the passbook look as it already is and adds a block of house rules that is
the same in all his products. `PRODUCT.md` still wins where the two differ. No
page changed. The gaps found so far are listed at the end of the file.

## 2026-12-22 — One check command, core rules in the repo, a worked example per money tool

Kalpit approved the setup plan for Opus 5.6 and Sonnet 5.6. Here it means:

- `scripts/check.sh` is the one home for the gates. CI and the deploy run it.
- `AGENTS.md` carries the five core rules, because cloud sessions can't read
  the owner's own rules file. The start-up script that tried to is gone.
- Each tax or money tool gets a browser test that types a worked example and
  checks the rupee figure. The 20 December mistakes had passed every test.
- The cold read runs on the current Sonnet at medium effort.

## 2026-12-17 — Resigning before an offer gets an answer on the leaving step

**Asked by Kalpit** (2026-12-17, in chat, about the gaps left from the
2026-12-11 persona review: "if worth fixing then fix them using claude code").
One gap was help deciding whether to resign before having an offer. The
"Thinking of leaving" step now ends with the savings check from the laid-off
page, in its own words (no layoff pay; notice is still paid, so the search can
run during it), and four common questions: whether to resign first, what money
is tied to dates, what to tell a recruiter about notice, and what changes on
the last day. Guidance only, no statutory claim and no figure of ours. Nothing
typed is saved. Rule 15: a cold read of the page by reviewers who know only the
site's name, pass mark written in the pull request before they saw it.

## 2026-12-17 — What you leave behind, turned into the joining bonus to ask for

**Asked by Kalpit** (2026-12-17, in chat: "if worth fixing then fix them using
claude code", about the gaps left from the 2026-12-11 persona review). A
senior switcher had no one place to add up what moving costs them. New tool
`/leave-behind/` on the offer step: shares or options vesting after the last
day, a bonus paid only to people on the rolls, a joining bonus to repay, a
notice buyout and anything else, all typed by the person, added up and rounded
up to the next ₹1,000 as the joining bonus to ask for, with an honest message
that offers documents for each amount (`PRODUCT.md`: we help people negotiate
honestly). No statute, no figure of ours, nothing saved. Rule 15: a cold read
of the tool's list row and first screen, pass mark written in the pull request
before the reviewers saw it.

## 2026-12-12 — This week's five actions, no stranger review this once, privacy line

**Decided by Kalpit** (2026-12-12, in chat, answering three questions):

- **Rule 9:** yes to the "This week" screen showing three to five weekly
  actions. `PRODUCT.md` rule 9 now lists it as its third exception (#185).
- **Rule 15:** "Let's proceed now". The stranger screenshot review is skipped
  for this release only (#186, #187, #189, #190, #191). The rule itself stands
  for later changes.
- **Privacy page:** yes to a line saying the referral finder's list holds the
  names of people the user plans to ask, kept only in that browser on their
  own device, and erased by the erase button (`privacy.saved.p4`, #188).

The same day he allowed agents to merge these pull requests once they are
reviewed and their checks pass, including the two that add storage keys
(#188 via #191, and #190), which `AGENTS.md` rule 1 otherwise leaves to him.

## 2026-12-11 — The "Applying or interviewing" step rebuilt around getting calls

**Decided by Kalpit** (2026-12-11), with "stay the guide, no job listings": he
asked to rebuild the step. It now leads with the profile fixer, then the
referral finder, interview prep, the tracker and where to find openings. No
CTC calculator up front: `real-hike` stays the offer step's lead, and its new
CTC hint also speaks to someone still applying (the CTC they plan to ask for).
Tracker cards follow: Researching opens the referral finder, Applied the
profile fixer ("No reply yet?") beside the follow-up, Interviewing interview
prep prefilled from the card. Needs rule-15 stranger screenshots before merge.

## 2026-12-11 — Stay the guide: no job listings, a page on where to find them

**Decided by Kalpit** (2026-12-11). Switch Karle stays the guide and does not
list, aggregate or search jobs. He asked for a page saying where to find
openings, and for the site to say plainly that listings are out of scope by
choice, as `PRODUCT.md` asks ("Say this on the page, not only here"). Built as
`/where-to-find-openings/` (stage 1), with the same line under the intro of
`/tools/`. Each board's line restates what the board says about itself on its
own pages, read 2026-12-11; no affiliate or tracking links.

## 2026-12-11 — Interview prep as prompts for your own AI, not a question bank

**Decided by Kalpit** (2026-12-11), with "stay the guide, no job listings": he
asked for real interview prep on the "Applying or interviewing" step and on
the tracker's Interviewing card. Built as prompts the person runs in their own
AI plus a short checklist, not a list of questions we write: `PRODUCT.md`
allows interview help since 2026-12-03 only from facts the user gave,
inventing nothing about them and giving no score, and rules out a browser that
calls a model. The page, `/interview-prep/` (stage 2), fills four prompts with
the company, role and round: research the company and team, build 4 to 5 STAR
stories by having the AI interview the person, what this round usually covers
with the AI saying where it guesses, and questions to ask back. Five checklist
items each fit in 15 minutes (rule 10); the salary question links to the
expected CTC script. A tracker card opens it as `?card=<id>`: company and role
are read on the device, never put in the URL.

## 2026-12-11 — A "This week" screen for the weekly routine

**Decided by Kalpit** (2026-12-11, in chat): the site stays the guide and does
not list jobs, and someone applying gets a weekly routine to come back to. The
first build is `/this-week/`: five actions of 15 minutes or less (apply to
three roles, follow up on anything older than a week, ask one person for a
referral, update one thing on the Naukri profile, prepare for one interview),
ticks that clear every Monday, the week of the search counted from the day
they started, a calendar file that repeats every Monday, and the installed app
opening on it once it holds data. Nothing is saved until the person taps
Start (`PRODUCT.md` rule 6).

**Open: a second exception to rule 9**, proposed in PR #185 and waiting for
Kalpit's yes. Rule 9 says one next thing, or a three-to-five-step "do this
now" checklist where the situation really is several small things at once.
A week of applying is that situation, so the screen shows all five. If he says
no, it shows one action a week instead.

**Settled 2026-12-12:** Kalpit said yes, so the screen shows all five (entry
above).

## 2026-12-05 — The fixer's round trip: readable answer, optional paste-back

**Decided by Kalpit** (2026-12-05, on a card), after mockups of three options
(thread "Improve the profile fixer flow"). He had suggested the AI answer in
JSON for the person to paste back. Chosen instead: prompt v4's readable answer
(numbered headings, a copy box per part) stays usable on its own in the AI
app, and the person may paste the whole answer back for step-by-step cards.
The page reads headings, not JSON: JSON reads like code to anyone who never
comes back, and one curly quote from the AI breaks it. Next: a resume file
made on the phone, with the name and contact details the AI never saw added
back locally.

## 2026-12-03 — Rules that held the site back are changed

**Decided by Kalpit** (2026-12-03, on a card: "Yes, all the changes"), after
an audit of every rule in the direction files (thread "Audit product rules
that block progress"). He had asked what the "no salary bands" rule was; he
had never heard of it. It was written by an agent in commit f89503a (PR #37,
2026-09-05) and not named in that PR's description, and the 2026-11-28 entry
below extended it to "no suggested percentage" on an agent's reading. Nearly
every rule in `PRODUCT.md` and `ROADMAP.md` was drafted by an agent inside a
large documentation pull request. His standing goal since 2026-12-02 is a
site that helps people switch; rules come second. A separate reviewer agent
checked each verdict.

What changes, each with the evidence behind it:

- **Salary guidance without invented numbers** (`PRODUCT.md`, What we do not
  do). The persona looking for her expected CTC scored 5 of 10 on three runs,
  the lowest of seven, with no guidance at all. Now: work back from the in-hand
  pay wanted, ask for a range whose bottom you would accept, read AmbitionBox,
  Glassdoor or Levels.fyi yourself. A market percentage or band only from a
  named, dated, published source. A flat "ask for 20 to 40%" was considered
  and rejected: it has no source, can hold an underpaid person down, and can
  price someone out in a weak market.
- **Who merges direction changes** (`AGENTS.md` rule 1, file headers). Kalpit
  said on 2026-11-26, about the rule-file pull requests: "can you merge these
  yourself? don't make me the bottleneck". That never reached the repo, so the
  written rule kept blocking merges (#152, #167 on 2026-12-03). An agent now
  merges a direction change to `PRODUCT.md` or `ROADMAP.md`, and a statutory
  change traced to a primary source (as the 2026-11-28 entry already allowed),
  when its checks pass. Kalpit still merges any change to what data is stored
  or sent, and to the rule and test in `PRIVACY.md`.
- **Real people now** (`ROADMAP.md`, Now). The ten-person test no longer waits
  for Kalpit's own review; both run side by side.
- **Ready messages, not prompts** (`PRODUCT.md`). Where a message can be
  written from a template, the user gets the finished message. The persona
  whose offer went quiet wanted the email and got an AI prompt with blanks.
  A feature that needs a model calls our own server, and passes `PRIVACY.md`.
- **Receipts one tap away** (`PRODUCT.md` rule 3). One plain line on how the
  number was worked out; sections behind a tap. 5 of 7 personas called the
  citations a wall of legal text.
- **Resume, profile and interview help in scope** (`PRODUCT.md`, `ROADMAP.md`),
  from the user's own facts and never with a score. Kalpit called the old
  refusals outdated on 2026-11-16.
- **Short checklists allowed** (`PRODUCT.md` rule 9): three to five "do this
  now" steps where a situation is several things at once. Two personas asked.
- **Fixer launch gate:** recommended as the made-up-resume eval instead of ten
  resumes Kalpit fixed by hand; overtaken the same day by the entry below, when
  the fixer became a prompt for the user's own AI. Left to that work.
- **Plain words first in Hindi** (`PRODUCT.md` rule 8).
- **Dropped:** the ban on a save-as-picture control, whose only reason was the
  ended plan trial.

Kept, because they protect people: every statutory number traced to a primary
source, English and Hindi both, the privacy test, no salary in URLs, no Naukri
or LinkedIn automation, no lying or stalling scripts, the erase control, and
no promotion or analytics until Kalpit sets a launch date.

Site changes follow in their own pull requests.

---

## 2026-12-03 — The profile fixer builds a prompt for the user's own AI

**Kalpit picked it** on a decision card ("Prompt for their own AI"), after the
launch eval. On a blind judge, every free model we could run on Workers AI
scored 5/10 at best (Gemma 4 26B, Qwen3.8, gpt-oss, Llama 4 Scout) against 8/10
for a strong model given the same rules, and Gemma wrote the target role as the
person's current title. So the page no longer calls a server: it takes contact
and personal details out in the browser, builds the prompt (eval prompt v3) and
offers Copy, Open ChatGPT and Open Gemini. Nothing is sent from the page, so
the fixer no longer needs the 2026-11-26 exception in `PRIVACY.md`. The Worker
code is removed; a paid model can come back later if people want one tap.

---

## 2026-12-03 — Tools open on their first question, not on a sample result

Kalpit chose "Yes, question first" on 2026-12-03, after the reviewer-ceiling
analysis (thread "Find what blocks 9/10 reviewer scores"). This replaces
`PRODUCT.md` rule 1 as written in September ("boot on example numbers behind an
`Example` chip") and its 2026-11-16 amendment.

Why: the sample result on a tool's first screen was the most repeated complaint
from fresh reviewers since 2026-11-16. People read it as their own answer, or
had to type over sample values; 6 of 7 personas on 2026-11-28 and all 4
reviewers on 2026-12-03 raised it, and it held scores at 7 to 8.

What changes: a tool opens on one empty question with a faded hint, and shows
the answer as soon as that question is answered. Code lands in its own pull
request, starting with the five persona pages (notice checklist, F&F checker,
in-hand hike, offer decoder, PF guide); other tools follow.

## 2026-12-03 — Hindi comes back now, ahead of the other fixes

Kalpit chose "Yes, Hindi pass next" on 2026-12-03, reversing the timing of the
2026-11-19 decision (Hindi hidden until after the rebuild). Why: both fresh
reviewers in the 2026-12-02 joining-page round said they would share the site
much more widely if it were in Hindi, and his new goal (2026-12-02) puts helping
people switch above earlier constraints.

How: an AI writer translated the 353 English strings added or changed since
2026-11-19, in the house style that `hindiStyle.test.ts` enforces; a separate AI
reviewer checked meaning, numbers and placeholders and fixed 16 (11 of them
meaning errors). `HINDI_ON` is true, `en-baseline.json` is deleted, the pending
list is empty, and the share block now also shows on Hindi pages. A native
writer's review stays in ROADMAP "Later".

## 2026-12-02 — The joining step leads with one joining checklist

An agent call under Kalpit's 2026-12-02 goal, "helping out to switch is
primary". Built from persona round 6 (spec in the project files, not this
repo): both live round-5 runs of a reviewer joining on Monday stayed at 6/10
because PF and the background check were two separate pages with no "I'm done".
- **`/start/joining/` now leads with `/joining-checklist/`**, not the PF guide
  (the lead since D3, 2026-11-16). The PF guide is the first other row, then
  the background check, tax declaration and two Form 16s. The relieving chaser's
  next step is now the checklist, and the checklist's is the background check.
- **PRODUCT rule 9 exception ("one next thing, never a list").** The page is a
  numbered list on purpose, of at most five steps with step 1 leading visually,
  because both reviewers asked for exactly that: a "do these this week" list
  with "when" on each step.
- **The answer stays first on a phone even when arriving from a step page.**
  Decision A (2026-11-28) puts the form first from a step page because a worked
  example would otherwise lead. This page has no example (the default is a true
  generic checklist), so the form card does not span rows and the carve-out does
  not apply.
- **"Your PF moves after you join, not before: Form 13 needs the new member ID
  from your new job."** Derived from `epf-transfer.step.form13` (Form 13 is filed
  with the new member ID). Practice guidance, no timing, no new claim. How long
  a transfer takes (EPF Scheme para 72(7)) is left for its own pull request.
- **The email to old HR copies with its brackets in**, as the expected CTC reply
  does (2026-11-28). Blank fields show as `[Your name]` and the like.
- Each of "UAN", "date of exit" and "Form 13" carries its short gloss in
  brackets the first time the answer uses it, in the PF guide's own words.
  Nothing is stored; no new storage key.

---

## 2026-12-02 — The PF guide answers "what do I do first"; the check page says what it checks

Kalpit said "go" on 2026-12-02 to a persona round (round 5, findings in the
project files, not this repo). A reviewer starting a new job on Monday found
the PF guide's big number ("Completed years of service: 3") did not tell him
what to do, and the background-check page was only a list of papers.
- **The PF guide's hero is now the one thing to do first**, as a sentence, in
  the existing priority (date of exit not marked, then a name or birth date
  mismatch, then Form 13). The years figure became one plain line under it.
  The separate "Do this first" box went, so the answer is not said twice. The
  visible "Checked against Schedule XI" line went because the receipt under
  the hero already cites both paragraphs; no citation changed.
- **The background-check page lists what the check usually looks at** (four
  points, from the page's existing guidance) and a numbered "Before you join"
  list of at most three steps, worked out by a new pure `bgvSteps` in the
  engine. No new legal claim.

---

## 2026-11-28 — The notice step leads with the notice checklist; a week tap goes on

Built from a persona review (round 3, findings in the project files, not this
repo). Two changes to the first screens, so rule 15's screenshots go to fresh
reviewers before merge:
- **The notice step (`/start/notice/`) leads with the notice period checklist**,
  not the resignation letter. This carries out what Kalpit decided in the
  2026-11-19 follow-ups entry below (step 4 is "led by tracking notice, the
  final settlement and the relieving letter, not the resignation letter"),
  which the code had not yet done. A reviewer on 90 days' notice found the
  checklist only as a small link above a big button for a letter he had
  already sent. The letter stays, as the first other row, "Not resigned yet:";
  the "Already resigned or on notice?" line went, since it now pointed at the
  page's own lead.
- **On `/resign-date/` a tap on the work week goes straight to the options**
  once the other answers are valid. A reviewer thinking of leaving never saw
  her safe resign date: it waited behind a second press of "See my options"
  that nothing asked for. The line under the gratuity date now also names the
  plain five-year date beside the earlier 4-years-plus date.

---

## 2026-11-28 — The expected CTC reply copies with its brackets in

Built from the round 3 persona review (findings in the project files, not this
repo). The expected CTC reply on What to say no longer locks Copy until the
role and both numbers are filled: blank fields stay as visible brackets
("[your expected CTC or range]") in the copied text, as the manager script
already did. This applies the standing owner decision "HR-script bracket
templates remain fill-after-copy" (under "Statutory and product decisions that
stand") to `expected-ctc`, which had been the exception. A reviewer asked for
her expected CTC could not copy the reply because the only blank was the
number she did not know. Above the form, three lines of method and a link to
the in-hand hike calculator take the place of a number; no market bands and no
suggested percentage, per `PRODUCT.md`.
**Amended 2026-12-03:** guidance on what to ask for is now in scope, without
invented numbers; see the 2026-12-03 entry above.

---

## 2026-11-28 — The F&F checker estimates what you are owed when you have no sheet

**Kalpit's decision D** (the laid-off page, 2026-11-28) carried into its lead
tool. A laid-off reviewer with no settlement sheet typed her own pay into the
checker and got her gross echoed back as "Recomputed net payable" with a green
tick, and her gratuity in small orange text. She wanted "HR should pay you
about ₹X: salary, leave, gratuity, total". So the checker opens with a
two-way choice: "I have HR's settlement sheet" (the checker, unchanged) or "I
don't have it yet" (an estimate: last month's salary, gratuity, unused leave,
less unpaid leave, one total). Arriving from `/start/laid-off/` opens the
estimate; a tapped choice is saved.

- The final month is gross × day of the month ÷ days in that month, a
  convention with its own source entry (`final-month-salary`), not the
  unpaid-leave ÷ 30.
- Gratuity in the estimate is the Code's floor on these dates, whether or not
  the checker's toggle is on, and is shown inside the total with its working
  (years × basic × 15/26). Code on Social Security, 2020 s.53(1)(b) pays
  gratuity on "retirement or resignation" after five years, and s.2(70) defines
  retirement as "termination of the service of an employee otherwise than on
  superannuation", so a layoff is covered; s.53(6) forfeiture is for
  termination for misconduct only.
- Leave is the gross amount only; the tax exemption needs history this mode
  does not ask.
- New fields in `switchkarle.fnf.v1`: `mode` and `leaveDays`. Old drafts load
  unchanged.

The standing line "F&F is claimed-vs-recomputed" below is amended: it still
holds for the checker mode.

---

## 2026-11-28 — Link previews per page, and "send this to a friend"

**Kalpit picked it** (2026-11-28, "all" from the coordinator's list, with "well
specced and well reviewed"). Every English page people send gets its own preview
card, and home, step pages, the plan and tool pages get a share block with
WhatsApp, Copy link, the phone's share sheet and (where there is no share sheet)
LinkedIn. Choices made in the spec and its review:
- The link carries only the page address. No UTM or ref tags, no counters, no
  numbers: a share never tells us anything and never carries what was typed.
- LinkedIn only where the phone has no share sheet: its share link opens a
  public post, and many readers are quietly planning to leave.
- The card pill says "Free. No login. Made for India." The old "100% private —
  runs entirely in your browser" stops being true for the whole site once the
  callback fixer sends text to our server.
- A share button the visitor chooses to tap, with nothing counted, is building
  so distribution is easy later (AGENTS.md rule 5), not distribution activity.

---

## 2026-11-28 — The last working day is counted the courts' way

Decided in the CA review thread (the project's coordinator made the call;
Kalpit had asked for the review to close its items "once and for all"). The
last working day is now resignation date + notice days, leaving the
resignation day out, as the Supreme Court reads a period counted "from" a
date (*Haru Das Gupta v. State of West Bengal*, AIR 1972 SC 1293). It was
resignation date + notice − 1. The tools say that a letter which counts the
resignation day itself ends one day earlier. Still a convention, not a
statute: the letter's wording decides.

---

## 2026-11-28 — An AI specialist review closes the chartered-accountant items

**Decided by Kalpit** (2026-11-28): "today's AI models with correct and current
knowledge [are] more capable than a CA ... Get a specialist CA AI agent, point it
to correct docs and data to review the requirements and close them once and for
all", and "feel free to merge PRs until you are happy". This reverses the rule
under "Parked — waiting on a chartered accountant" that only a human CA's
written answer may move a constant to `VERIFIED`. What still holds: every
number traces to a primary source (an Act, Rule, notification, circular or
judgment), never a blog, and an item the law itself does not settle stays open
and says so. Claude merges the statutory pull requests from this review once
`check` and `e2e` pass. The review's report is in the project files, not this
repo.

---

## 2026-11-28 — Four changes after a goal-based persona review

**Decided by Kalpit** ("Yes to all 4", 2026-11-28), after seven fresh reviewers,
each with one goal (laid off, 90-day notice, offer in hand, expected CTC,
thinking of leaving, joining, a ChatGPT sceptic), went through the live site
from screenshots. None fully got what they came for. Findings are in the
project files, not this repo.

- **A. Form first when arriving from a step page.** Six of seven read the
  worked example as their own result.
- **B. Sources fold to one line on every tool**, as the Decoder has since
  2026-11-13: how many documents and when, with sections, conventions and open
  review points behind "Show the full list". Five of seven read the inline
  sections and the open review points as doubt about the whole answer. Wording
  unchanged; a separate review of the open points is under way.
- **C. The offer step leads with the in-hand hike calculator** (offer against
  current pay), the Decoder second. Reviewers holding an offer asked "how much
  more a month?", which the Decoder alone does not answer.
- **D. A short page for people who were laid off.**

## 2026-11-26 — Claude merges the fixer's rule-file pull requests

**Decided by Kalpit** ("can you merge these yourself? don't make me the
bottleneck"), about the callback fixer's direction pull request (#129), which
`AGENTS.md` rule 1 reserves for him. Claude merged #129 once `check` and `e2e`
passed, and merges the fixer's pull requests the same way, watching the deploy
and its smoke test. Whether this extends to every direction pull request is
not yet written into `AGENTS.md`; until he says so, it covers the fixer's work.

## 2026-11-26 — Build the callback fixer: AI on one page, through our own server

**Decided by Kalpit** ("if you are confident about the plan let's do it",
2026-11-26), after a written plan, five fresh reviewers playing job switchers
and a Gemini second opinion. The plan is in the project files, not this repo.

What: one page that takes a resume and an optional role and gives the roles it
fits best, Naukri and LinkedIn headlines, skills to add, the top three bullets
rewritten and the biggest gap, with optional add-ons after the result.

Why: people get stuck in the middle of a search (no recruiter calls, momentum
gone by week two), not at the exit where most tools sit. Kalpit already fixes
resumes for people by hand; the page does that automatically on a free model.

How, and the calls inside it:
- **Workers AI on the free plan** in Kalpit's Cloudflare account. Past the
  free daily quota it errors and charges nothing. Gemini's free tier was
  rejected because Google may use free-tier inputs to improve its products,
  which `PRIVACY.md` forbids. Kalpit: the free quota is enough for now.
- **His Cloudflare account counts as a destination he controls** for
  `PRIVACY.md`, on Cloudflare's no-training and zero-retention terms. Logs off.
- **Only facts already in the resume.** Missing facts are flagged, never
  invented, and code checks that no number appears in an answer unless it is in
  the resume (Gemini found the mock inventing "9% to 4%").
- **No email check-ins and no counters**, so the analytics ban stands.
  Outcomes come from Kalpit asking the people he sends it to.
- **The long-notice company list is separate**, its own page, later.
- `PRODUCT.md`, `ROADMAP.md` and `PRIVACY.md` changed in their own pull request,
  merged by Kalpit, before the code.

## 2026-11-19 — Follow-ups to the rebuild: notice step renamed, hike question reworded, supporting dates folded

**Decided by Kalpit** (relayed as the rebuild's follow-ups). Step 4 is now
"Notice period and exit" (was "Resigning or on notice"), led by tracking notice,
the final settlement and the relieving letter, not the resignation letter. The
plan's hike question names the current employer and says to skip when no hike is
due. On the plan's answer page the gratuity and hike dates fold behind "How this
date was worked out", so one date stands out. All of this copy was written by
Gemini through `agy` and checked for length and facts by Claude; new strings are
on the Hindi list. Fitting five step cards on the first Hindi screen waits for
the Hindi pass, since those cards are still English there.

## 2026-11-19 — The new home page went live although the step pages missed their cold-read bar

**Decided by Kalpit.** The rebuild plan required flow C (each reviewer at a step
sees the first screen of that step's page) to pass before the home page switch:
at least 5 of 6 say what the main button gives them and that the page is for
them. It missed three times. On the last run (after the notice page gained
"Already resigned?" and "Laid off or asked to leave?" above its card), 6 of 6
knew what the main button gives them and each found their own tool in one tap,
but only 3 of 6 said the page is for them. The other three said "partly"
because of how the step is named: someone laid off is not "resigning",
someone already on notice does not need the resignation letter the step leads
with, and someone only thinking of leaving felt the step assumed more. The plan
says to stop after two failed rounds and show Kalpit; he chose to go live
(#124) rather than rename the notice step or hold. Renaming the steps or
changing the notice step's lead stays open for the people test.

## 2026-11-19 — Hindi waits until the English rebuild is finished

**Decided by Kalpit.** During the front-door rebuild the English site and its
words are built and finished first; Hindi is switched back on afterwards as one
translation pass, so no step of the rebuild waits on Hindi.

How: Hindi is hidden, not removed. `HINDI_ON` in `src/data/site.ts` is false, so
no English page offers the language switch or links into `/hi/`. The `/hi/`
pages still build, stay in the sitemap and `hreflang`, and keep their tests, so
the machinery cannot rot. Keeping Hindi visible meanwhile was rejected: a
half-translated page, new English lines among old Hindi ones, is the confusion
the rebuild removes, and the site has no users or distribution yet, so nobody
loses a Hindi site they used.

Every English string that is new or reworded since the rebuild began
(`src/i18n/en-baseline.json`) must be listed in `src/i18n/hi-pending.ts`, which
a test enforces: that list is the Hindi pass's whole job. `AGENTS.md` rule 4
carries the exception until the pass ends it.

## 2026-11-16 — The front door is rebuilt: say what the site is, ask which step you are at

**Decided by Kalpit.** He showed the site to someone who had never seen it. She
could not tell what it was about, found too much text, and did not know why she
was being asked questions; she understood the site only on the all-tools page.
Four reviewers given only the site's name and screenshots reproduced each
point. He chose a rebuild of everything a visitor meets before a tool: the home
page, five step pages, the plan on its own page, all tools regrouped, plain
names. The calculations, the tools, the look and the privacy promise stay.

**The plan-as-front-door trial of 2026-09-07 ends here**, before its ten-person
test. It is moved, not removed: the plan is the first tool for someone thinking
of leaving. "The journey starts at 'I'm done here'" stays settled; that person
is the first of the five steps, and visitors now read it as "Thinking of
leaving".

**The plan for the rebuild was itself checked before any building**, on the
same day: three mock-ups of the home page shown to eighteen reviewers with no
context, and five expert reviews. The mock-up that is being built passed with 8
of 8. Kalpit approved merging this direction change in his own words that day.

**A new standing rule, `PRODUCT.md` rule 15:** a cold read by reviewers who
know only the site's name, with a pass mark written down first, before any
change to the front door merges; and people before launch.

**`docs/DIRECTION.md` is deleted** with this entry, as the roadmap said to do
once the trial's outcome was recorded.

## 2026-11-13 — Governance tidy: one list of gates, decisions written down

A review of the governance files found the rules stated in several places and
the newest owner decisions written nowhere in the repo. Changed: the gate list
lives only in `AGENTS.md`; the standing requirements below point at `AGENTS.md`
instead of repeating its rules; `AGENTS.md` gained "How to work here", which
includes recording an owner decision here the day it is made. The three entries
that follow (2026-11-08, 2026-11-07, 2026-10-31) were written on this date from
the pull requests and the session notes of the time.

## 2026-11-13 — The Decoder's sources shorten to one line

**Decided by Kalpit (project thread, 2026-11-13).** Under the Decoder's answer
the receipt now reads "Sources: N documents, checked <first> – <last> · How we
check numbers", and the full list of documents, sections and open points sits
behind "Show the full list" (`Receipt compact` in `src/components/ui.tsx`). He
chose this over keeping the whole list visible. The other tools keep the full
receipt: theirs are short. `PRODUCT.md` rule 3 still holds, since the section
and the date checked are one tap from the number.

**Amended 2026-11-28 (wording only).** After the round 3 persona review, where
three reviewers asked "a list of what?" and one read the line's dates as
contradicting the footer's, the line reads "Sources: N documents behind this
answer, checked <first> – <last>" and the toggle "Show the sources behind this
answer". Same count, same dates, same list behind the tap; the footer's
site-wide "Sources checked" range is unchanged. Findings are in the project
files, not this repo.

## 2026-11-13 — No "70–90% of target" for variable pay

**Decided by Kalpit (project thread, 2026-11-13).** The offer-comparison
prompt told the AI to assume variable pay lands at 70–90% of target. No source
for that range was ever found. The prompt now asks for 50%, 75% and 100% side
by side and for what was actually paid last year
(`src/prompts/templates.ts`). The same range sat in the Decoder's
variable-pay red flag, in English and Hindi, as a statement of fact; it now
says the payout can fall below target, with no figure.

## 2026-11-13 — Kalpit tests the door himself before the ten-person test

**Decided by Kalpit (project thread, 2026-11-13).** Asked whether to start the
ten-person test now or after a CA review, he chose neither: he goes through
the site himself first, a one-person review, when he is free. What he finds
may be built on before anyone else sees the site. The ten-person test starts
only once he says he is happy; its pass mark in `ROADMAP.md` is unchanged.

## 2026-11-13 — Cloudflare in front of the site, required checks on `main`

**Done by Kalpit (2026-11-13), as he reported in the project thread.** Both were approved on 2026-10-31. The DNS
records are proxied, SSL is Full and HTTP redirects to HTTPS; the settings
that must hold are listed in `DEPLOY.md`. Verified from outside the same day:
pages are served by Cloudflare. Two things were not yet right at that check
and were sent back to him: Cloudflare Web Analytics was adding its script to
every page (the Content Security Policy blocked it, so nothing was sent, but
the smoke test failed on all 70 pages), and `/_astro/` files still told
browsers to cache for ten minutes, not a year.

## 2026-11-13 — Agents may merge their own green pull requests

**Decided by Kalpit (project thread, 2026-11-13).** Asked whether the 7 Nov
merge approval should become the standing rule or end with the polish work, he
chose the standing rule. `AGENTS.md` rule 1 now says: an agent may merge its
own pull request when `check` and `e2e` are green on the latest commit, and
must watch the deploy and the smoke test afterwards. Still his alone to merge:
anything touching `PRODUCT.md`, `ROADMAP.md` or `PRIVACY.md`, anything that
changes what data is stored or sent, and any statutory number, citation or
legal claim. *Why:* the written rule said "never" while the practice since
7 Nov was the opposite, and he had been the bottleneck on green pull requests.
**Amended 2026-12-03:** direction and statutory pull requests may now be
merged by an agent too; only data and `PRIVACY.md` rule changes stay his. See
the 2026-12-03 entry above.

## 2026-11-08 — Astro 7, and how Dependabot is handled

The site moved to Astro 7 with `@astrojs/react` 7 and `@vite-pwa/astro` 2 in
one change (PR #107), which cleared the open Astro security advisories. Each of
the three failed CI when bumped alone, so `.github/dependabot.yml` now groups
their major versions into one pull request. `@types/node` major bumps are
ignored (PR #108): the site builds and runs on Node 22, and the types should
not describe a newer Node than that.

## 2026-11-07 — Owner decisions after the re-audit

**Decided by Kalpit (project thread, 2026-11-07).**

- **Direction files by pull request.** An agent may propose an edit to
  `PRODUCT.md` or `ROADMAP.md` as its own pull request; only Kalpit merges it.
  Before this, agents could only describe the edit in a hand-off.
- **Merging during the polish programme.** Kalpit approved Claude merging its
  own pull requests, checks green, until the production-polish goal was met,
  because he had become the bottleneck on a long queue of green pull requests.
  The approval was given for that programme. It became the standing rule on
  2026-11-13; see that entry.
- **No old addresses or saved data to preserve before launch.** "No one has
  used it till now. Think of it as a brand new project." The seven script
  pages lost their own URLs (PR #100) and became `/what-to-say/#<slug>`. This
  reverses "Every URL stays" below.
- **Gratuity work week defaults to five days** in the gratuity calculator and
  the F&F checker, and the screen says five days is assumed (PR #100). He
  overrode the six-day recommendation: most of this audience works five.
- **Footer privacy line:** "Runs in your browser. Nothing you type is sent
  anywhere." One line, no "never".
- **Hindi:** the brand is written "Switch Karle" in Latin letters in Hindi page
  titles; code-mixed tool names are fine.
- **Red-flag scanner:** unsourced claims about named companies were removed.
- **Kept as is:** no dark mode for now; the logo's "Karle" stays ink; the
  sticky in-hand bar on Decoder phones; sample figures drawn in ink; his
  personal email in the footer.

## 2026-10-31 — The site moves to switchkarle.fyi, and the polish programme

**Decided by Kalpit (project thread, 2026-10-31).**

- The site moved to `https://switchkarle.fyi` with `base: '/'` (PR #71).
- He approved the polish plan's decisions: the new look; sample answers on
  every tool; the live-dates front door; navigation by journey stage (the
  seven stages in `PRODUCT.md`, one per tool); plain tool names, with the old
  names kept as search keywords; one "What to say" page for the seven scripts;
  trust pages (About, Sources, Privacy, Terms) that name him; a label on dates
  whose count is contested; Cloudflare in front of the site and required
  checks on `main` (both still his to switch on); one branch per batch.
- The same day he said `ROADMAP.md`, `PRODUCT.md` and the docs are not
  absolute: agents may propose changes to them.

## 2026-10-24 — Tools ask for the work city, not only the state

**Decided by Kalpit (project chat, 2026-10-24).** The 50% HRA limb belongs to
eight cities (Rule 279(1)(c), Income-tax Rules, 2026), not to states, so the
state proxy was wrong for Pune-vs-Nagpur or Bengaluru-vs-Mysuru. The Decoder
and Relocation now ask for a city: the state's qualifying cities plus
"Elsewhere in <state>" (`src/engine/city.ts`). `OfferInput.city` decides the
limb when set; `old.metro` is kept only for offers saved before the field
existed. Tamil Nadu and Kerala professional tax is set town by town, so the
Decoder warns when the state figure may not be the user's (Tamil Nadu shows
Chennai's verified rate; no Kerala town is verified).

The same day an AI-only check of the CA questions against primary sources
(no CA available) moved TN and OD to ₹2,500 and AS to ₹2,496 and PY to
₹2,500. See `docs/ARCHITECTURE.md` for the status table.

## 2026-09-28 — Leave encashment on resignation is exempt; Karnataka PT is ₹2,500

**Fixed, not decided.** `src/engine/leaveEncash.ts` treated resignation as
fully taxable and cited the repealed s.10(10AA). s.19(1) Table Sl. No. 14 of
the Income-tax Act, 2025 exempts the cash equivalent of leave salary "at the
time of his retirement, whether on superannuation or otherwise" as the least
of four limbs: (a) leave at credit capped at 30 days per year of actual
service, (b) 10 months' average salary, (c) the amount notified under
s.536(2) — ₹25,00,000, per CBDT Notification No. 31/2023, S.O. 2276(E), 24 May
2023, carried forward from the repealed 1961 Act — and (d) the amount actually
received. "Retirement ... whether on superannuation or otherwise" reaches
resignation: CIT v. D.P. Malhotra, Bombay High Court, 28 March 1997, held the
phrase covers "all cases of retirement ... even on resignation by the
employee". The tool now computes limbs (c) and (d) — `exempt = min(gross,
₹25,00,000)` — for both resignation and retirement, and names the two limbs it
cannot compute (they can only lower the exempt amount, never raise it) in the
verdict copy. Every s.10(10AA) citation is removed.

## 2026-09-28 — Karnataka professional tax is ₹2,500, not ₹2,400

**Fixed, not decided.** `src/engine/professionalTax.ts` had KA at ₹2,400.
Karnataka Act No. 33 of 2025 (Karnataka Tax on Profession, Trades, Callings
and Employments (Amendment) Act, 2025), in force 1 April 2025, substituted
Schedule Sl. No. 1: ₹200/month except February, ₹300 in February, for salary
>= ₹25,000/month — ₹2,500/year (200×11 + 300). Relocation and compare-offers
goldens that used KA vs MH to show a state-PT delta needed a new pair since
both are now ₹2,500; they now use TN (₹2,190).

## 2026-09-27 — Two calls on the discovery sweep

**Decided by Kalpit.**

- **Prompts stay in English on `/hi/` pages.** Prompt Studio's templates and
  the offer-goes-cold prompt are text the user pastes into their own AI, and
  they stay English. The page chrome around them is translated. This is a
  choice, not a gap: a future parity sweep should not re-flag it.
- **The F&F checker keeps the five-day reading when the work week is
  unknown**, the one that agrees with a user who ticks "I believe I am
  eligible". The gratuity tool's own default stays six. The checker now says
  so in a line under the flags whenever the assumption changes the answer
  (`fnf-checker.weekAssumed`).

## 2026-09-27 — Gratuity fast path counts days worked, not calendar days

**Fixed, not decided.** s.54(B)(a): the employee "has actually worked under the
employer for not less than— (i) one hundred and ninety days, in the case of
... an establishment which works for less than six days in a week; and (ii)
two hundred and forty days, in any other case" — a count of days actually
worked, not calendar days. Its Explanation adds back only four kinds of
absence: a lay-off, leave with full wages earned in the previous year, an
accident absence arising from the work, and maternity leave up to 26 weeks. A
weekly off is not on that list. The
engine was counting calendar days from the fourth anniversary, so it put the
fast-path date 40–76 days too early depending on the work week — a user
resigning on the date the product showed could actually still be short and
lose gratuity.

**What changed:** `src/engine/dates.ts` gained `workingDaysBetween()` and
`nthWorkingDayFrom()` (Mon–Fri on a 5-day week, Mon–Sat on a 6-day week, UTC).
`gratuityEligibilityDate()` and the s.54 fast-path check in `gratuity()` now
count working days from the fourth anniversary instead of calendar days.
Public holidays and unpaid or unearned leave are still not modelled, so the
date shown is always the **earliest possible** — never later than the real
one, which is the safe direction to be wrong in.

**Ravi (joined 12 January 2022), before and after:**

| Reading | Before (calendar days) | After (working days) |
|---|---|---|
| 5-day week | 21 July 2026 | 2 October 2026 |
| 6-day week | 9 September 2026 | 17 October 2026 |

**Not cited:** the four-years-plus reading of s.54(B)(a) as a fast path into a
fifth year is the courts', not the section's own words — unchanged from the
existing `VERIFIED` marker in `src/engine/gratuity.ts`.

---

## 2026-09-27 — Income-tax Rules, 2026 and the Rs 25,000 EPF ceiling

**Found, not decided.** Two primary sources landed in the same session:

- **HRA 50% limb now covers eight cities, not four.** The Income-tax Rules,
  2026 (G.S.R. 198(E), 20 March 2026, in force 1 April 2026) replace Rule 2A
  of the 1962 Rules / s.10(13A) of the 1961 Act. Rule 279(1)(c), Table Sl.No.
  1, lists "Mumbai, Kolkata, Delhi, Chennai, Hyderabad, Pune, Ahmedabad and
  Bengaluru" at 50% of salary; "Any other place" is 40%. `HRA_METRO_STATE_CODES`
  in `src/engine/salary.ts` now adds KA (Bengaluru), TG (Hyderabad) and GJ
  (Ahmedabad) to DL/MH/WB/TN — state codes remain a city proxy, so this also
  marks MH's Pune and KA/TG/GJ's non-qualifying towns as false positives, same
  as before. `hraExemptionAnnual`'s least-of-three formula matches Rule 279(1)
  (a)-(c) exactly and is now `VERIFIED`, not `CANDIDATE`.
- **EPF wage ceiling is ₹25,000/month, not ₹15,000.** S.O. 5109(E), 17
  September 2026, under s.2(89) of the Code on Social Security, 2020,
  notifies "rupees twenty-five thousand (₹25,000) per month as the wage
  ceiling for the purposes of Chapter III of the said Code, with effect from
  the date of publication," superseding S.O. 2702(E) of 29 May 2026.
  `src/engine/salary.ts` now exports `EPF_WAGE_CEILING_ANNUAL = 300_000` and
  the capped-PF golden moved from ₹21,600/yr to ₹36,000/yr.
- Also re-cited while in the file: multi-employer salary TDS declaration is
  s.392(4)(a)(i) of the Income-tax Act, 2025 (not s.392(2), which is not a
  subsection of that Act); the employee's evidence-of-claims declaration is
  Rule 205 / Form No. 124 of the Income-tax Rules, 2026 under s.392(5)(b)
  (replacing Rule 26C / Form 12BB); perquisite valuation is Rule 15 of the
  Income-tax Rules, 2026 (replacing Rule 3 of the 1962 Rules — substance
  unchanged).

---

## 2026-09-27 — Gratuity re-cited to the Code on Social Security, 2020

**Found, not decided.** The four Labour Codes took effect on 21 November 2025.
The Code on Social Security, 2020 repealed the Payment of Gratuity Act, 1972
(S.O. 5319(E), commencing s.164(1) item 6). On 23 August 2026 the gratuity
engine was marked `VERIFIED` against the repealed Act, from a labour.gov.in PDF
that now returns 404, and six user-facing strings named it as the law.

**What moved, from the Code's own text** (India Code PDF of Act 36 of 2020):
eligibility is s.53(1) with s.54, which keeps the 190/240-day rule; the 15/26
formula and the six-month rounding are s.53(2) and its Explanation 3; the
ten-employee threshold is the First Schedule. Those are re-verified and cited
to the Code. Two things did change:

- **The base is "wages", not basic + DA.** s.2(88) starts from basic, DA and
  retaining allowance, then adds back whatever the excluded parts of pay (HRA,
  conveyance and the rest of (a) to (i)) exceed one-half of all remuneration
  by. The engine only sees basic + DA, so its figure is now a floor, and the
  gratuity tool says so. Computing the Code's wages from a CTC breakdown is
  parked for the CA: which components count is the contested part.
- **The ₹20L ceiling is now "as may be notified" (s.53(3)).** None was found
  under the Code, including in the final Social Security (Central) Rules, 2026
  (G.S.R. 344(E), 8 May 2026). ₹20L is the 2018 notification under the old
  Act, kept as `CANDIDATE`.

**Why it went unnoticed:** a `VERIFIED` marker records that a number matches a
document. Nothing checked that the document was still law.
`src/engine/repealedLaw.test.ts` now fails if copy or a marker cites the
repealed Act again. It guards this one repeal, not the next one.

---

## 2026-09-07 — The front door becomes a dated plan, as a trial

**Ended 2026-11-16**, before its ten-person test: the plan moved off the home
page to its own page. See the entry of that date.

**Decided by Kalpit.** The first visit stops being a board and a grid of
calculators. It becomes three questions, the dates they produce, a resign date to
pick, and one button that keeps the dates. Three colleagues rejected the site,
and what they meant was that they arrived stuck at "I want to leave and cannot
start" and were handed tools that only matter later.

**It is a trial, not a settled direction.** Ten people, a pass mark written down
before anyone sees it, and a miss-twice-and-stop rule. Both live in `ROADMAP.md`.
The screen-by-screen spec is `docs/DIRECTION.md`, which is deleted once the
result is recorded there.

**Rule 5 retired**, in place and keeping its number so the five references below
it survive. His reasoning: most people do this on a personal device in the
evening, and designing every screen around the few who open it at work taxes
everyone else. "The site is called Switch Karle, the URL says so, and so do the
tab title and the installed app. A rule the product's own name breaks on every
page is decoration." Rule 6, nothing persists unless the user chose it, is a
separate promise and it stands. The panic switch stays on the roadmap as an
opt-in.

**`PRODUCT.md` and `ROADMAP.md` were edited by an agent**, under Kalpit's
explicit authorisation on 2026-09-07 for the direction-reset absorption: once
now, and once more when the ten-person trial result is recorded, so the two
files never carry two different premises at once. He also authorised merging
those PRs and the Phase 0 PR via subagents. Outside those edits, the standing
rule is unchanged: agents never edit either file, and Kalpit merges.

---

## 2026-09-05 — An erase control, and storage that waits for the user

**Decided:** ship the ROADMAP "Now" item as two halves — the erase button, and
the reason it could not work without a second fix.

**Why the second half was not optional.** The erase button worked and then
re-seeded storage on its own reload. Every tool boots by reading its key and
echoing what it loaded back, so opening a tool wrote its example numbers to
disk before the user typed anything. The home page renders the tracker, so
*every visitor to the front page* got a key written to a disk their employer may
own. That is PRODUCT.md rule 6 ("nothing persists unless the user chose
persistence") broken on the exact machine the product worries about, and it made
the erase button a claim rather than a fact.

**Mechanism, and the one that was rejected.** Skip by shape, not by value: the
first write after a boot read that found nothing does not create the key. The
obvious alternative — remember the default and skip a write equal to it — was
designed, reviewed and thrown away: it works only for the ~10 tools that pass
their real default as the `readJson` fallback, and the other ~13 read with a
`null` fallback and build their default themselves, so half the app would have
kept re-seeding while looking fixed.

**What it costs.** Storage cannot tell an echo of a computed default from a real
edit, so the skip is spent on the first save after a boot read whatever it
carries. Safe only because every tool echoes on mount. The decoder does not —
it holds its write when seeded from a tracker card — and lost the user's first
edit until `releaseBootEcho` was added. That bug was found by verifying the
change in a browser, not by a test going red, and is now pinned by a test that
fails without the fix.

**Scope held.** Erase covers `localStorage`, not the PWA precache (site assets,
no user input, returns on the next load) and not browser history. Both said out
loud in the dialog and in `PRIVACY.md` rather than quietly omitted.

**Consequence to know** *(superseded for `notice-buyout` on 2026-09-06 by the
current-job record below — it no longer reads the decoder at all; the paragraph
still describes `form16-shock`)*: `notice-buyout` and `form16-shock` decide
whether to inherit from the decoder by testing whether its key exists. Someone who opens the
decoder and types nothing no longer counts as having an offer, so those tools use
their own fixtures — correct, and it stops them presenting example numbers as
"from your decoder". **Open for Kalpit:** confirm that reads right, and whether
erase should also clear the PWA cache.

---

## 2026-09-05 — Current-job pay gets one home, separate from the new offer

**Decided by Kalpit**, asked directly: build a shared "your current job" record
rather than simply dropping the wrong seed or extending the decoder.

**The bug it answers.** `notice-buyout` seeds monthly basic, gross and unserved
days from `decodeOffer(loadOffer())` — the **new** offer. A notice buyout is owed
to the current employer out of current pay, so decoding a 30 LPA offer inflates
it. `resignation-letter` does the same with the notice period, for a letter
addressed to the current employer. Review found `notice-tracker` does it too, on
the same field, to count down notice served at the current employer.

**Why a shared record rather than nothing.** Five tools ask for current-job pay
separately today (`gratuity.lastDrawnBasicDA`, `leave-encashment.monthlyBasic`,
`fnf-checker.monthlyBasic`/`monthlyGross`, `notice-buyout.monthlyBasic`/
`monthlyGross`). PRODUCT.md rule 7: a value already typed is never asked for
twice.

**Two "basic" numbers, never merged.** Review caught this before any code
shipped: `gratuity` asks for **basic + DA** and says so in its hint, while
`notice-buyout` and `leave-encashment` ask for plain **basic** and their engines
use it raw. One shared field would hand a wrong number to anyone with a DA
component. The record therefore carries `monthlyBasic` and `monthlyBasicDA` as
separate fields that never cross-seed. `fnf-checker` feeds its `monthlyBasic`
into the gratuity engine as `lastDrawnBasicDA` internally
(`src/engine/fnf.ts:89-94`), so that field is already ambiguous between the two —
**pre-existing, unresolved, and Kalpit's to decide.**

**Built 2026-09-05**, branch `feat/current-job-record`. `src/data/currentJob.ts`
holds the shared record and calls `releaseBootEcho` on read, per the design
above. All six tools wired: `notice-buyout`, `resignation-letter` and
`notice-tracker` no longer touch the decoder; `gratuity`, `leave-encashment` and
`fnf-checker` moved from their own storage-only fields to the shared one where
it applies. Two build-time decisions for Kalpit to confirm, not re-derive from
the diff:

(a) The Example chip's rule got stricter than "Decoder-seeded values count as
Entered": a field the record fills, sitting next to a fixture the user has not
touched in *that* tool, still shows the Example chip until the user types in
that specific tool. A record-filled basic beside example dates is not a verdict
the user asked for.

(b) A field a tool never writes back to the record fills a **fresh draft only**.
Found in review, reproduced in a browser: re-applying the record over a saved
draft reset a negotiated 10 unserved days to 60, and replaced the F&F sheet's
claimed gross with the real one — which made the checker compare the sheet
against itself and find nothing wrong. `fillFromCurrentJob` now takes the two
maps separately.

(c) `fnf-checker` reads the record's plain `monthlyBasic`, and its own engine
already feeds that number to gratuity's calculation as basic+DA
(`src/engine/fnf.ts:89-94`) — the pre-existing ambiguity noted above is
unchanged by this work and still his to decide.

---

## 2026-09-05 — The journey starts at "I'm done here"

**Decided:** a person who has decided to leave but has applied nowhere is a
Switch Karle user, and they are the *first* user. The site covers the whole arc
of a switch from that moment to surviving ninety days at the new job.

**And:** it does not help you find openings. No job listings, aggregation,
resumes, ATS scoring, cover letters or interview banks — permanently, on
reputational grounds, not capacity. You find roles on Naukri or LinkedIn.

**Why it matters technically:** the product currently inherits from *the offer* —
`src/data/defaults.ts` exports `loadOffer()` and `DECODER_STORAGE_KEY`, and five
tools carry the `ui.inherit` disclosure. Nothing inherits from the current job;
there is no `switchkarle.currentjob.v1`. That absence is the old
"journey-starts-at-the-offer" model encoded in the schema, and it is what has to
change for this decision to be true in the product rather than only in a document.

*Closed 2026-09-06 (PR #39): the key exists, spelled `switchkarle.current-job.v1`,
and six tools read it. See the entry above.*

**Recorded with it:** three tools that ship today — `gratuity`,
`leave-encashment`, `notice-buyout` — take only current-job inputs and no offer
field. Someone at this stage can already price what leaving costs them.

## 2026-09-05 — Raw-text persistence: keep the default, disclose it

`redactor`, `bond-scanner` and `resignation-letter` save the raw pasted text —
un-redacted payslip, bond clause, resignation draft — to plaintext `localStorage`
indefinitely, with nothing on screen saying so. Flagged the same day in
`docs/ARCHITECTURE.md` with three options: keep the default and disclose it,
make the three tools in-memory only, or add a session-only mode.

**Decided: keep the default, disclose it.** No storage behaviour changed. Each
tool's existing hint now says the text saves on this device only and is never
uploaded — `redactor.textHint`, `bond-scanner.textHint`, and a new
`resignation-letter.formHint`. One line, three tools, EN + HI.

## 2026-09-05 — `PRODUCT.md` created; two unbidden strategy docs deleted

`docs/STRATEGIC_SYNTHESIS_AND_TIERED_ROADMAP.md` and
`docs/UNCONSTRAINED_RESEARCH_AUDIT.md` were agent-written, untracked,
self-authorised, and about 100KB between them. One declared itself
"Authoritative Reference Document" while proposing to relax the distribution
embargo and the English+Hindi parity rule — both decisions only Kalpit makes.

A salvage pass kept **two items out of the pair**, both now in
`docs/ARCHITECTURE.md`: the raw-text persistence gap in `redactor` /
`bond-scanner` / `resignation-letter`, and one candidate panic-switch mechanism.
Nearly everything else they proposed as new already ships. One claim actively
contradicted the code: they asserted a settled 0% GST answer on notice-buyout
recovery, where `src/i18n/en.ts` correctly calls it disputed and computes
nothing. The code was right.

**The structural fix:** the repo had rules (`AGENTS.md`), priorities
(`ROADMAP.md`) and technical truth (`docs/ARCHITECTURE.md`) but no definition of
the product, so every agent inferred it from the code and the code was downstream
of whoever argued last. `PRODUCT.md` is now that definition, and `AGENTS.md`
carries a one-home-per-fact table so the next agent writes into an existing file
instead of inventing a new one.

## 2026-08-31 — Merge wave, PRs #20–#36

Shipped in one day: tracker restore safety (#20), ingest core (#21), mobile
header bloat (#22), applied-on dates (#23), CSP plus the `check:csp` gate (#25),
tracker hardening (#26), and the audit rounds that followed (#30, #31, #32, #34,
#36) which brought the stranded sweep, ingest and coverage work back onto main.

**ROADMAP.md was not updated afterwards.** As of 2026-09-05 it still lists both
"Now" items and four of five "Next" items as pending when all six shipped here or
in #18. Since `AGENTS.md` tells every agent to answer "what's next" from that
file, an agent starting cold would rebuild finished work. Correcting it is
Kalpit's — agents propose in a handoff.

## 2026-08-30 — The tracker became the home page

**Reverses the 2026-08-29 decision below.** The tool grid moved inside a
collapsed disclosure and the Kanban board became the page.

**The evidence, stated accurately:** commit `6d160c7`'s message reads
"Colleagues bounced off the 29-item grid within seconds ('I can just ask ChatGPT
this'), and the application tracker was the one part they wanted." That is
informal hallway feedback from the owner — no recorded sample size, no method, no
analytics, and there are zero users. The code comment in
`src/tools/home/index.tsx` compresses it to "Research killed the tool-menu home",
which reads as a study and is not one.

**Note for whoever revisits this:** the objection recorded was *substitutability
by a chatbot*, not menu length. Hiding the tools answered a different complaint
than the one that was made. `PRODUCT.md` now carries the answer to the objection
that was actually raised.

## 2026-08-30 — Notes mode deleted; local-first became a default, not a boundary

Notes mode was removed rather than parked: it renamed the site and hid four
chrome elements while leaving company names, LPA chips and stage words fully
visible. A disguise that leaves the incriminating half on screen is worse than
none. Replacement requirement and design notes: `docs/ARCHITECTURE.md`.

Separately, the absolutist "nothing ever leaves the device" rule was retired.
User data may leave only to deliver a feature the user explicitly turned on, only
to a destination Kalpit controls, and only while it stays on. Nothing today does.
Full test: `PRIVACY.md`.

## 2026-08-29 — Home became a grid in journey order — REVERSED 2026-08-30

Three pinned starters, then the four category phases. The registry had carried
`category` and `stage` on every tool for months and the page ignored both;
ordering moved to `src/data/home.ts`, pure and tested.

Superseded the next day by the entry above. The ordering logic survived and is
still what the collapsed disclosure renders.

## 2026-08-23 — Quality cycle C1 → 5.2 (PR #8)

The statutory correction pass, audited by five independent agents. Money math and
citations passed clean; UAN/Aadhaar pattern ordering, four missing Example
states, placeholder-leaking copy gates and English letter bodies on `/hi/` were
found and fixed on the same PR.

**The correction that matters most:** the rebate citation was wrong — it said
s.157 of an "Act 2026" that does not exist. It is s.156 of the Income-tax Act,
2025, verified against the official PDF, and `src/engine/tax.ts` now carries the
disproof of the old one inline. This is the concrete reason the never-cite-an-AI
rule exists.

Executed slice detail lives in git history on `quality/suite-pass`. The golden
tables in `gratuity.test.ts`, `engine.test.ts` and `fnf.test.ts` are the
executable spec for correct money math.

---

## Standing requirements — always binding

Rules 1 to 5 are the "Never do these five things" list in `AGENTS.md`, and
rule 6 is its "one architectural rule" (`src/engine/**` is pure TypeScript;
engines return ids and the UI maps them through `t()`). They are stated there
and not repeated here. Two more are recorded only here:

7. No shared cross-tool profile blob. Read-only pulls from another island's
   storage key are allowed.
   **Amended 2026-09-06 (PR #39), needs Kalpit's confirmation.** He decided on
   2026-09-05 to build a shared current-job record, and six tools now write to
   it — a read-only pull, which is what this rule permitted, could not have
   worked, because no single tool owns the current job. The rule as written
   forbids what he asked for, so it is amended rather than quietly broken. What
   still holds: one narrow record of facts about the current job
   (`src/data/currentJob.ts`; four numbers then, seven fields since
   2026-09-07), written only from a keystroke, never merged with
   the offer, carrying no name, employer or identifier, and erasable with
   everything else. A general profile blob spanning offer, identity and history
   stays forbidden.
8. Nothing user-copyable may contain `CANDIDATE:`, leftover `[placeholders]`,
   labour-commissioner threats, "helper draft", "in the bank" phrasing on an
   estimate, or a rupee the page invented. Empty page → no verdict; untouched
   fixture → Example chip; entered values → verdict allowed.
   *(Unenforced by any test as of 2026-09-05 — true by inspection only.)*

## Statutory and product decisions that stand

- Notice-buyout: formula unchanged, dual basis displayed, Decoder seeds cash
  gross, GST and tax treatment shown as **disputed — not computed**.
- F&F is claimed-vs-recomputed. No dispute-mail feature.
  **Amended 2026-11-28:** that is the "I have HR's settlement sheet" mode; a
  second mode estimates what is owed when there is no sheet yet (see the
  2026-11-28 entry above).
- Punjab ₹2,400 is State Development Tax (PSDT Act 2018). BR/JH/CG/SK/ML/TR
  stay ₹0 with `PT_AMOUNT_UNVERIFIED`. KA is ₹2,500 (Karnataka Act No. 33 of
  2025, in force 1 April 2025) — see the 2026-09-28 entry above. AS ₹2,496,
  PY ₹2,500, TN ₹2,500 (Chennai) and OD ₹2,500 — see the 2026-10-24 entry.
- HRA now keeps the eight-city metro limb (Mumbai, Kolkata, Delhi, Chennai,
  Hyderabad, Pune, Ahmedabad, Bengaluru), primary-sourced 2026-09-27 to Rule
  279 of the Income-tax Rules, 2026. The work city decides the limb since
  2026-10-24; before that, state codes were a city proxy.
- Gratuity: eligibility (Code on Social Security, 2020 s.53(1) with s.54 — 5y,
  or 4y + 190 / 240 days on a 5-day / 6-day week) is a separate test from
  payable years (s.53(2)). **Amended 2026-09-27:** the 190/240-day count is
  WORKING days actually worked under s.54(B)(a) and its Explanation, not
  calendar days — weekly offs excluded, public holidays and unearned leave
  not modelled, so the date shown is the earliest possible. ₹20L cap is
  `CANDIDATE` under s.53(3). Was PGA s.2A / s.4(2) / s.4(3) until the Act's
  repeal on 21 November 2025.
- Example detection uses each island's own fixture constant. Decoder-seeded
  values count as Entered, not Example. **Amended 2026-09-06 (PR #39):** the six
  tools on the current-job record compare against their boot state instead, so a
  record-filled field still shows the Example chip until the user types in that
  tool. The decoder no longer seeds any of them.
- Every URL stays. **Reversed 2026-11-07:** nothing has launched, so no old
  address needs keeping; see the 2026-11-07 entry above.
- HR-script bracket templates remain fill-after-copy, by owner decision.

**Retired 2026-09-05:** the 2026-08-23 cycle locks "no new tool" and "no
three-door IA, no category headings". The first was a one-PR freeze, not a
product rule. The second was contradicted by shipped code within a week —
`src/tools/home/index.tsx` renders category headings today.

## Parked — waiting on a chartered accountant — CLOSED 2026-11-28

**Closed 2026-11-28** by Kalpit's decision that an AI specialist review against
primary sources closes these (entry at the top). What each item became is in
`docs/ARCHITECTURE.md` ("Statutory constants") and `src/data/sources.ts`. Still
open after that review, and shown as open on the site: the 4 years + 190/240
days reading (a High Court split), whether a plain "special allowance" counts
in gratuity wages, and professional tax for JH/CG/ML/TR and the unreached state
schedules (MH, GJ, AP, WB, KL). Not computed by choice: s.424/s.425 interest and
a PF withdrawal TDS rupee.

The text below is kept as it was.

Every constant below stays `CANDIDATE` until a human CA answers in writing with a
primary source. An AI reading tax blogs does not count and never will. When the
answer arrives: one new PR, `VERIFIED` from that source.

**Note 2026-10-24:** Kalpit has no CA available. That day's pass checked the
open items against primary sources only (Acts, rules, notifications, official
rate charts) and moved the ones a document settled to `VERIFIED`; see that
entry above. What a document alone cannot settle stays here.

| ID | Item | Why parked |
|---|---|---|
| C4 | Professional tax for JH/CG/ML/TR (AS and PY verified 2026-10-24; BR, SK, MP and Odisha's repeal 2026-11-28) | No primary state-Act figure reached |
| C12 | Notice-period GST / tax / gross-up | Shown as disputed, not computed |
| C13 | s.234B/C interest | Deliberately not modelled |
| C14 | ESOP Rule-15 FMV | Awaiting review |
| C15 | PF withdrawal TDS in rupees | Awaiting review |
| — | Gratuity ceiling under Code s.53(3) | No notification under the Code found; ₹20L carries only if s.164(2)(a) saves the 2018 one |
| — | Gratuity on the Code's "wages" (s.2(88)) from a CTC breakdown | Which components count toward the 50% add-back is contested |
| — | real-hike rent wipe · clawback two-date · counter-offer in-hands | Unless Kalpit names them |
