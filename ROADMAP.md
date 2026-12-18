# ROADMAP — Switch Karle

Kalpit owns this file. An agent changes it only in its own pull request, with
nothing else in it, and since 2026-11-26 may merge that when its checks pass.

## Settled — do not re-open

These have been decided. Re-opening them wastes time:

- **Domain: `switchkarle.fyi`.** Bought 2026-08-22 on Spaceship, DNS pointed at
  Cloudflare. Nothing to buy, no TLD to choose.
- **The domain is connected.** The site moved to `switchkarle.fyi` on
  2026-10-31 (PR #71).
- **No redirect from `kalpit.me/switch-karle/`.** Owner decision. Old links
  need no preservation.
- **No human CA review.** Decided 2026-11-28: an AI specialist review against
  primary sources (Acts, Rules, notifications, judgments) closed the CA
  questions. Every number still traces to a primary source; a point the law
  leaves open says so on the site. See `docs/DECISIONS.md` 2026-11-28.
- **Notes mode is deleted**, not parked in code. The replacement is the
  keyboard panic switch in Later.
- **The journey starts at "I'm done here."** Decided to leave, applied nowhere.
  That person is the first user, not an edge case.
- **The site owns the whole switch, not the listings.** You find openings on
  Naukri or LinkedIn. No job boards and no ATS scores. Help with the user's
  own resume, profile and interview preparation is in scope since 2026-12-03,
  from their own facts and with no score (see `PRODUCT.md`).
- **Raw text stays saved on device with disclosure.** Disclosed in copy; we do
  not upload anything.
- **The erase button is built.** Shipped 2026-09-05 in PR #38, in the footer of
  every page and again in the tracker. Storage also stopped writing a key just
  because a tool was opened.
- **Current-job pay has its own record**, separate from the new offer. Shipped
  2026-09-06 in PR #39: `switchkarle.current-job.v1`, six tools on it. Notice
  buyout, the resignation letter and the notice tracker no longer inherit the
  new offer's CTC.

## Now

- **Five next steps from looking at rivals.** Decided 2026-12-18. Built in
  this order, one draft pull request each. Each waits for Kalpit's review of
  the last, done with Gemini at phone width as the stranger look of rule 15.
  The pass mark is written here before that review. No page names a
  competitor, and nothing new is stored or sent beyond the device.
  1. *Look at rivals first.* A rule in `AGENTS.md`: before a new tool or a
     big change to one, half a page in `docs/rivals/<tool>.md` on the top
     three rivals, what each does better, the one idea to copy and how ours
     wins. The first note is the tracker's. Process only, no review.
  2. *Follow-up dates in the tracker.* A card in Applied or Interviewing
     offers "Follow up on [date]?" with one tap for "In 7 days", empty until
     tapped, changeable and clearable. This week lists overdue follow-ups
     first, by company, linked to the recruiter follow-up script.
     *Pass mark:* shown a card in Applied, the reviewer finds how to set a
     reminder to chase it without being told; shown This week with one
     overdue, the reviewer names the company to chase and where the message
     is. Both in English and Hindi.
  3. *Whole offer letter check.* One box to paste the letter's text, "nothing
     is sent" said above it. A one-line headline ("3 things to ask HR about
     before you sign"), then each flagged clause in plain words with its
     clause library entry and source; a bond or payback amount links to the
     real hike. Rules run on the device, no AI call. No score, no upload, no
     legal advice. *Pass mark:* on a sample letter with a bond and a
     non-compete, the headline and both flags show within a second, and the
     reviewer can say from the first screen what to ask HR and that nothing
     left the phone.
  4. *Interview practice round.* "Which round?" (HR, technical, manager),
     then a prompt for the user's own AI that asks five questions one at a
     time and gives feedback; HR rounds always include notice period,
     expected CTC and why you are leaving. Then a five-line self-check kept
     on the device, linked to the notice and expected CTC scripts. No voice,
     no recording, no scoring by our AI. *Pass mark:* a fresh visitor gets
     from "Which round?" to a copied prompt in two taps, and the reviewer can
     say what to do with it.
  5. *Say what the in-hand pages check.* Real hike's and Your offer's title,
     description and one line under the first question say what this checks
     that most calculators do not ask: how much variable pay is really paid,
     PF on full or capped basic, and ESOPs. The first screen is otherwise
     unchanged. *Pass mark:* from the title, description and first screen
     alone, the reviewer names at least two of the three checks, and the
     page still opens on its first question.
  *Why:* Kalpit's UX briefs for the next steps after comparing rivals,
  2026-12-18. "What you leave behind" was the first and shipped in PR #205.

- **Applying or interviewing, rebuilt.** Decided 2026-12-11. Kalpit's
  decision: Switch Karle stays the guide around the search and lists no jobs.
  The Applying step leads with the callback fixer, not the hike calculator,
  which moves to "I have an offer". It adds interview preparation (prompts
  for your own AI, filled from the company and role, no question bank), the
  referral finder, and a page on which job site suits whom that says on the
  site that listings are left out by choice. Tracker cards point to the next
  of these by stage. The laid-off page gains an "available to join
  immediately" line, a runway check and a layoff explanation. A "This week"
  screen, kept on the device, holds three to five weekly actions with a week
  count and a weekly calendar reminder, and the installed app opens on it.
  *Why:* the middle of the search, applying with no calls and no momentum,
  is where people stall, and it had the thinnest help on the site.
  *Rule 15:* Kalpit waived the stranger screenshot review for this release
  on 2026-12-12, so it merges without one.

- **The callback fixer.** Decided 2026-11-26; own-AI mode decided 2026-12-03.
  One page, one job: paste or upload a resume, optionally name a role, and get
  a ready prompt for the user's own ChatGPT or Gemini that returns the roles it
  fits best, a Naukri and a LinkedIn headline, skills to add, the top three
  bullets rewritten and the biggest gap, using only facts already in the
  resume. Contact and personal details are removed on the device; nothing is
  sent from the page. Free hosted models scored 5/10 on a blind judge against
  8/10 for a strong model with the same prompt, so the user's own AI does the
  writing. Also on the page: a job post added to the prompt, a "when can you
  join?" answer for any notice period or for someone laid off, and a WhatsApp
  share of the link.
  *Why:* people get stuck in the middle of the search, with no recruiter calls
  and momentum gone by week two, not at the exit where most tools sit.
  *Before launch:* on ten resumes Kalpit already fixed by hand, ours is at least
  as good as plain ChatGPT on 7 and invents nothing on all 10.
  *Then:* 15 to 20 people Kalpit knows, at least 5 of them friends of friends.
  Day 3: did you update Naukri? Day 14: recruiter calls, against the two weeks
  before. No email sign-up and no counters.
- **A front door that says what the site is and asks which step you are at.**
  Decided 2026-11-16, after the first cold viewing of the site. A new home
  page, five step pages, the plan on its own page, all tools regrouped under
  the five steps, plain names. The plan is moved, not removed: it is the first
  tool for someone thinking of leaving.
  *Why:* the first person shown the site cold could not tell what it was, and
  four reviewers who knew only its name read the home page as a resign-date
  calculator.
  *The pass mark, written down before anyone sees it.* Reviewers who know only
  the site's name see the first phone screen. 7 of 8 can say what the site is,
  and every reviewer who is at a step taps the card for that step. Then people
  Kalpit has told nothing: they can say what it is and which they would tap.
  *Status 2026-11-16:* a mock-up of the home page passed with 8 of 8
  reviewers. Nothing is built yet.
- **Real people, now.** Changed 2026-12-03: the ten-person test no longer
  waits for Kalpit's own review. Both run side by side, because every score so
  far comes from AI reviewers and only real people can say whether the site
  helped. What Kalpit finds in his own pass still gets built on.
- **The ten-person test, on the new front door.** Decided 2026-11-13;
  rewritten 2026-11-16 when the plan stopped being the home page. Ten people who have said in the last six months that they
  want to leave. No warning about a follow-up. A week later, four questions
  about what already happened. Did the first action: 5 of 10. Picked a date:
  4 of 10. Kept the dates somewhere, calendar or screenshot or sent to
  someone: 4 of 10. Opened it again: 3 of 10.
  *Miss the first two and stop building.* Missing "opened it again" is a
  different failure and must not be read as the same one: a site with no
  server cannot reach anyone, and that is a known limit.
  *Status 2026-11-16:* not started. The plan was live as the home page from
  2026-11-07 to the rebuild and was never put to the ten.

## Next

- **Get referred.** Added 2026-12-05. For each company on the tracker: how
  to find the people you already know there with LinkedIn's own free filter, a
  finished message to copy that carries what a referrer needs (the job link,
  three lines on why you fit, the resume), and a "referral asked" mark on the
  card with one nudge after five days. Template text, no AI call, no server,
  no listings, no LinkedIn automation: the user searches and sends.
  *Why:* the callback fixer's problem, no recruiter calls by week two, has a
  second half. A referral gets a call that a cold application does not, and
  most people never ask, or ask with nothing the referrer can submit.
  `PRODUCT.md` already names a referral as a way in; nothing on the site helped
  anyone get one.
  *Not built on LinkedIn's connections download:* from 2026-12-20 it keeps
  only names and profile links, dropping company and title (TechRadar,
  2026-12-01).
  *Pass mark, proposed for Kalpit to confirm before building:* of ten people
  shown it, 4 send at least one referral ask within a week.

- **A list of companies that hire people on a long notice period.** Its own
  page, separate from the fixer, each entry backed by a dated public source
  and re-checked every six months. Nothing negative about a named company.
  *Status 2026-12-02:* parked. A search found no reliable dated public source:
  job posts expire within weeks and careers pages do not state a notice
  policy. The honest reply for "what is your notice period?" shipped instead
  (What to say, PR #151). Unparks if a source that lasts is found.

## Later

- **Native-quality Hindi review.** A native writer reading every Hindi phrase
  on the site.
  *Why:* Current Hindi is an AI-written draft and needs human verification
  before launch.
- **Browser panic switch.** A quick keyboard shortcut that immediately disguises
  the screen as generic office work.
  *Why:* Open-plan offices need instant camouflage when someone walks past.

## Done

Shipped, kept here so they are not proposed again:

- **The tracker accepts a company with no job title** (PR #150, 2026-12-02),
  and closed applications go to an archive instead of being deleted.
- **A laid-off person sees what they are owed without HR's sheet.** The F&F
  checker's estimate mode (PR #145, 2026-12-02).
- **The ten actions, and the screen you come back to.** Shipped 2026-11-07
  (PR #69). Plan dates fill gratuity, F&F, the letter and the notice tracker
  (PR #89). Built before the trial result, so it stands or falls with it.
- **The tools sit behind their stages.** Every tool has one journey stage
  (PR #87, mapping approved 2026-10-31), ends with a Next link in stage order
  (PR #89), and `/tools/` lists them by stage (PR #97).
- **Say what the site is, on the home page.** Reopened 2026-11-16, see Now.
  The line shipped on 2026-11-07 sat above "Find the safest day to resign",
  and no reviewer who came to the site cold understood from it what the site
  was.
- **Link paths fixed before the domain cutover.** `check:base` guards them.
- **Intent words in tool search.** "quit", "in hand", "hike" and Hindi words
  find tools (`src/lib/palette.test.ts`).
- **When an offer goes cold.** The `offer-goes-cold` tool.
- **Surviving the first 90 days.** PF transfer, BGV prep, tax declaration and
  the two-Form-16 shock all ship.

## Waiting on Kalpit

- **The ten-person test**: picking the ten people and sending the link. His
  own review of the site runs alongside it. See Now.
- **Two Cloudflare settings.** Required checks on `main` and Cloudflare in
  front of the site are on since 2026-11-13. Still to fix: Web Analytics must
  be off, and the `/_astro/` cache rule needs a one-year browser TTL.

## Not doing

Permanently rejected on reputational, ethical, or privacy grounds:

- Job listings, aggregation, search · Naukri Resdex or LinkedIn automation
- ATS scores or any score for a resume or profile
- Multi-offer stalling engines and pretextual negotiation scripts
- Generic AI chatbot wrapper, or direct browser-to-LLM-API calls (the callback
  fixer hands the user a prompt for their own AI)
- Salary or personal data in a URL hash or query string
- IndexedDB
- **A one-tap Google Calendar template link.** It is genuinely better than a
  downloaded file, and it sends the user's dates to Google before they have
  chosen anything. That fails the test in `PRIVACY.md`. Written down so it is
  not proposed again as an obvious improvement.

**Parked, not rejected.** All promotion, analytics, SEO submission, and
marketing. Unparks only when Kalpit sets a date.
