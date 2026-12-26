# Architecture — Switch Karle

This describes the **repo as it is on `main`**, not a product roadmap.
Direction lives in `ROADMAP.md`. Do not add a second strategy document here.

## Shape

Astro static site, React islands, Tailwind 4 tokens in `src/index.css`. One
`site` + `base` in `site.config.mjs` / `astro.config.mjs`. Today:

- `site`: `https://switchkarle.fyi`
- `base`: `/`

The cutover to `https://switchkarle.fyi` with `base: '/'` shipped on
2026-10-31 (commit cf32df7). Nothing in this repo redirects from the old
`kalpit.me/switch-karle/`; GitHub Pages itself answers that URL with a 301 now
that the repo has a custom domain (see `DEPLOY.md`). See `ROADMAP.md` — the
domain question is settled and must not be re-opened.

```
src/
  engine/          pure TS — never imports react (purity.test.ts)
  tools/<slug>/    one island per tool (form + result); the nine script
                   situations live inside tools/what-to-say (no own page),
                   tools/home is the home page (five step cards),
                   tools/plan is /resign-date/, tools/door is
                   /start/<id>/ and tools/all-tools is /tools/ — none of
                   these are registry tools
  tracker/         the application board: types, store, undo snapshot
  components/ui.tsx  shared primitives only — do not restyle per tool
  data/tools.ts    registry: grid, routes, sitemap, cmdk palette
  data/journey.ts  the seven journey stages (`ToolDef.journey`), the list
                   view of them (`listSections`), and each tool's "Next"
                   link (components/NextStep.tsx renders it)
  data/doors.ts    the five steps visitors pick from (doors in code): which
                   stages each covers, its lead tool and up to four more
  prompts/         text the user hands to their own AI — English literals,
                   not i18n keys, because they are content and not UI chrome
  lib/storage.ts   switchkarle.<tool>.v<N>
  lib/             also: today, formatDate, langPath — anything that reads the
                   clock or the URL and so cannot live in engine/
  i18n/            en.ts canonical; hi.ts + hi-suite.ts full EN→HI parity
  layouts/Base.astro  head contract, hreflang en/hi/x-default, PWA register
  pages/[tool].astro + pages/hi/[tool].astro  EN and Hindi twins
  pages/tools.astro + pages/hi/tools.astro    the all-tools list
  pages/resign-date.astro (+ hi/)             the plan's own page (PLAN_PAGE)
  pages/start/[door].astro (+ hi/)            the five step pages + /start/laid-off/ (data/doors.ts)
  pages/open.astro                            the installed app's start page, /open/ (see "PWA")
```

**Step pages and the plan's page (the front-door rebuild, 2026-11-16).**
`/start/<id>/` (`tools/door`) shows one door from `data/doors.ts`: its lead tool
as the page's only dark button, up to four more as rows (`components/ToolRow.tsx`,
shared with `/tools/`), and a link to that door's section of `/tools/`. A step
page passes `current='start/<id>'` to `IslandRoot`, never the bare id, so the
language switch and `slugFromPath` see the two-part path. `/start/laid-off/`
(`LAID_OFF`, decision D 2026-11-28) is a sixth page from the same component: not
a home card, no stage, no `/tools/` section; the home page's and the notice
step's "Laid off or asked to leave?" lines link to it. Under its tools it
adds three sections (`tools/door/LaidOffMore.tsx`, 2026-12-11): a runway
check (`runway()` in `src/engine/runway.ts`: savings ÷ monthly fixed costs,
both in whole rupees, savings down and costs up, whole months rounded down and
the rest as days of a 30-day month, also down; it opens empty and keeps the
two figures in memory only, no storage key), "Available to join immediately"
with one profile line to copy and a figure quoted from the foundit Insights
Tracker (Feb 2026 Hiring Trends, a market source, shown inline with its name,
date and link because `src/data/sources.ts` holds statutory rules only), and
a link to the `layoff-reason` situation of What to say. The notice step leads
with the notice period checklist since 2026-11-28; the resignation letter is
its first other row, prefixed "Not resigned yet:" (`door.<id>.when.<slug>`).
The applying step leads with the profile fixer since 2026-12-11, then the
referral finder, interview prep, the tracker and where to find openings; it
shows no CTC tool up front (`real-hike` leads the offer step only). Under its
tools it links to `/this-week/` (`WeeklyRoutine` in `tools/door/index.tsx`,
2026-12-16), a plain link that reads and saves nothing.
The joining step leads with the joining checklist since 2026-12-02; its form
does not span rows, so it stays under the answer on a phone even from a step
page (no worked example there). Arriving on any page from
a step page, an inline script in `Base.astro` sets `data-from-step` on `<html>`
(same-origin referrer only), and `index.css` puts the tool's form before its
worked example on a phone (decision A). Since 2026-12-03 (PRODUCT rule 1)
every calculator opens on its question instead (the Decoder, in-hand hike,
notice checklist, F&F checker and PF guide first; the other twelve the same
day): the visitor's own facts start empty (the Decoder's
`BLANK_OFFER`; the Decoder never saves an empty CTC), `ResultHero` shows only
a `waiting` line until they are filled, and `useAsking` in `ui.tsx` sets
`data-asking` on the tool's grid, which keeps the form above the answer on a
phone for the whole visit. Only a figure the visitor typed or saved elsewhere
(a Decoder offer, the shared current-job record, the plan's dates) fills a
field; while a tool waits it may compute on placeholder figures so its code
has numbers, but nothing from them is shown.
`/resign-date/`
(`tools/plan/page.tsx`) renders `Plan` with `current=PLAN_PAGE`; since
2026-11-19 it is the plan's only page, and every link back to the plan (the
last "Next" link, search, the step page, the calendar file's event link via
`planSiteUrl()`) goes there. Neither `PLAN_PAGE` nor `start` is a registry tool;
`tools.test.ts` and `scripts/new-tool.mjs` reserve both. Search lists the five
steps after the tools. Above every tool's `<h1>` (and on `/resign-date/`) the Shell
prints "More for:" with a link to each door in `doorsFor(slug)`, then
the laid-off page when it lists the tool (`moreForDoors`, 2026-12-16).

Every interactive tool is: **golden tests (first) → pure engine function → island
wired to `VerdictBanner` + `Disclaimer` + `NextStep` → registry row with its
`journey` stage → a `NEXT_STEP` entry in `data/journey.ts` → `en.ts` keys**. The
catch-all picks up the slug. `node scripts/new-tool.mjs <slug>` scaffolds that
loop (and patches `ToolIslands.astro` with one static import — Astro cannot hydrate a
variable component). A new tool also gets a link-preview card: run
`UPDATE_OG=1 npx vitest run src/data/ogCards.test.ts && node scripts/make-og-images.mjs`
(see "Head contract"); the same command after changing a tool's title or short
description.

**Journey stages and the "Next" link.** Each tool's stage is `ToolDef.journey`
(one of the seven in `PRODUCT.md`, mapping approved 2026-10-31). `NEXT_STEP` in
`src/data/journey.ts` holds only the walk order: each tool's one next tool, in
journey order, with form16-shock leading back to the plan. `NextStep` renders it
after the result and names the stage when the link crosses into a later one.
`src/data/journey.test.ts` fails if a tool has no next step, if a link steps
back a stage, or if following "Next" from any tool cycles before the end of
stage 6.

**Navigation (batch 6, 2026-11; Home since 2026-11-19).** The header
(`components/Shell.tsx`) holds two places — "Home" and "All tools" (`/tools/`,
`TOOLS_PAGE`) —
then search (`components/CommandPalette.tsx`) and the EN/हिन्दी switch. No tool
has a tab of its own; every tool is one tap from `/tools/` and from search.
Below 360px the wordmark is visually hidden (the mark stays, the name stays for
screen readers) so the bar keeps to two rows.

**The tool list has one home.** `/tools/` (`tools/all-tools`) renders
`doorListSections()` from `data/doors.ts`: the five steps, each with its name,
its one-line "what", its lead tool first (tagged "Start here"), then its other
tools as rows. Each section's id is the door id (`/tools/#offer`), and a
sticky row of five jump links sits under the header. The plan is the first row
of `leaving`; What to say's situations fold into one row per step, named
`whatToSay.row.<door>` when that key exists. `listSections()` (seven stages)
still feeds the home page's tool count. The home page does not keep a
second list; it links to `/tools/`, with a count from `distinctToolCount()`.
Tool names are the plain names of COPY-05 (decision 5, 2026-10-31); a tool's
former names sit in its `keywords`, so search still finds "Decoder" or
"Prompt Studio". Slugs did not change.

**What to say: one page, nine situations.** The nine scripts (`SCRIPT_SLUGS`
in `data/hrScripts.ts`) are situations of one page, `what-to-say`
(decision 4, 2026-10-31). In the registry each script keeps its `ToolDef`, its
`journey` stage and its slug, and carries `partOf: 'what-to-say'`; the
`what-to-say` entry is the page itself. Lists fold the situations into one
"What to say" row per stage that has any (stages 2, 3 and 4), linking to that
stage's first situation; search lists the page and every situation.

Since 2026-11-07 (Kalpit: no users yet, so no old addresses to keep) the
situations have no pages of their own. `pageTools()` in `data/tools.ts` leaves
them out of the routes and the sitemap, and `scripts/check-seo.mjs`
(`pageSlugs`) does the same. Every link to a situation goes through
`toolHref()` in `lib/toolHref.ts`: `/what-to-say/#buyout-ask` (or
`/hi/what-to-say/#buyout-ask`). The hash names a situation, never anything
typed. `/what-to-say/` opens on the picker with nothing picked; the island
reads the hash on load and on `hashchange`/`popstate`. Picking a situation
swaps it in place (`history.pushState` to `#<slug>`, the tab title follows,
Back and Forward walk the picks), and the language switch carries the hash to
the twin (`setLang` in `i18n/index.ts`), so a reload, a shared link and the
other language land on the same situation. Nothing was renamed in storage:
the scripts keep no draft of their own, and the resignation talk script still
only reads `switchkarle.resignation.v1`. The What to say page shows no Next
link until a situation is picked; after that, Next follows that situation's
`NEXT_STEP`. `decline-accepted` is the one situation whose Next goes back to
the plan before stage 6 (the person just backed out of an offer).

**Where to find openings (2026-12-11).** Switch Karle lists no jobs, by
choice (`PRODUCT.md`, "What we do not do"). `/where-to-find-openings/`
(`tools/where-to-find-openings`, stage 1, Next after the callback fixer) is a
registry tool with a text-only island in the clause-library pattern: which job
site suits whom, job alerts, keeping a Naukri profile current, a link to
`fix-my-profile`. Board links are plain (no query string, no hash) with
`rel="noopener noreferrer"`; nothing on the page talks to any job site. Its
verdict line (`where-to-find-openings.verdict`) is also printed under the
intro of `/tools/` (`data-no-listings`) with a link to the page.
`e2e/structure.spec.ts` checks both.

**From IT services to a product company (2026-12-16).**
`/services-to-product/` (`tools/services-to-product`, stage 1) is a text-only
registry page in the same pattern: six short sections of guidance (no
statute, no salary figure, no named company), each ending on the tool that
does that part (profile fixer, interview prep, referral finder, where to find
openings, the notice period reply, in-hand hike, ESOP). A side path: nothing
leads to it, and its Next is the referral finder. Not on the applying step's
short list; it shows on `/tools/` and in search.

**What you leave behind (2026-12-17).** `/leave-behind/` (`tools/leave-behind`,
stage 3, engine `engine/leaveBehind.ts`) adds up the amounts a person gives up
by moving now (shares or options vesting after the last day, a bonus paid only
to people on the rolls, a joining bonus to repay, a notice buyout, anything
else) and rounds the total up to the next ₹1,000 as the joining bonus to ask
for, with a message to copy. Every amount is typed by the person; no statute
and no figure of ours. Nothing is saved: no storage key. In the walk order it
sits between the ESOP check and relocation.

**Common questions (2026-12-16).** Four pages carry a short "common
questions" section for the searches that lead to them: notice buyout,
referral finder, in-hand hike and `/start/laid-off/`. `src/data/guides.ts`
lists them by the page's `current`; `components/Guide.tsx` renders them from
`Shell`, after the page's own content, so the answers are in the served HTML.
Copy is `guide.<id>.*` in the dictionaries. A legal sentence restates a rule
already traced (`rests` names its `sources.ts` entry) and shows its primary
document; nothing new is cited. The same strings become `FAQPage` JSON-LD in
the page's language (`guideJsonLd`, from `[tool].astro` and
`start/[door].astro`, both languages; the PF guide keeps its own FAQ). A step
page may carry its own search title and description
(`door.<id>.seoTitle`, `door.<id>.seoDescription`); only the laid-off page
does. `src/data/guides.test.ts` and `e2e/guides.spec.ts` check them.

## Head contract

Every prerendered HTML route has a unique `<title>`, meta description, canonical,
OG title/description/url/image, `og:site_name`, `og:locale` and `og:image:alt`
and `og:image:type` (1200×630 PNG), `twitter:card=summary_large_image`, and
`hreflang` en + hi + x-default.

**Preview cards (2026-11-28).** Every English page people send has its own
card: home, `/tools/`, `/resign-date/`, the six `/start/<id>/` pages and every
tool page, at `public/og/p/<name>.png` (`start/offer` → `start-offer`, home →
`home`), each about 20 KB. The list and its text are one function,
`ogCards()` in `src/data/ogCards.ts`: title from the page's own name
(`titleKey`, `door.<id>.name`, `home.headline`, ...), one line from the tool's
`descKey` or an `og.*` key, and the `og.pill` footer. Other English pages (about,
privacy, terms, sources, the 404) use `public/og/default.png`. Since 2026-12-16
every Hindi twin of a carded page has its own Hindi card at
`public/og/hi/<name>.png` (same list, Hindi strings, `lang: 'hi'`, drawn with
Noto Sans Devanagari); other Hindi pages keep `public/og/default-hi.png`.
`OG_LANG=hi` (or `en`) makes the generator draw one language only, so the
other PNGs stay byte for byte. The image URL ends
in `?v=<hash of the card text>` so WhatsApp, LinkedIn and Facebook caches pick
up a redrawn card; `og:image:alt` is the card's title and line.
`ogCards.test.ts` fails when a card's text differs from `scripts/og-cards.json`
(the text each PNG was drawn with) or a PNG is missing; the fix is
`UPDATE_OG=1 npx vitest run src/data/ogCards.test.ts && node scripts/make-og-images.mjs`
(by hand, needs Chromium; the build never does). The generator fails if text
overflows. `check-seo` fails when a page's og:image is not a 1200×630 PNG in
`dist/` under 300 KB. `og/**` stays out of the service worker precache. Hindi
titles use `— स्विच कर ले` so they do not collide with English. Home adds JSON-LD
`WebApplication`. `/hi/` twins live at `src/pages/hi/`.

`sitemap.xml` and `robots.txt` are generated from the registry plus `/tools/`,
`/resign-date/`, the six `/start/<id>/` pages (five steps and laid-off) and the info pages (EN + HI locs).
Allow-all. Generated ≠ submitted. No sitemap-index. No analytics scripts —
`check-seo.mjs` greps `dist/` for `googletagmanager|gtag|plausible|umami|fathom`.

## PWA

`@vite-pwa/astro` Workbox `generateSW`, precache-all HTML, **`navigateFallback`
explicitly unset**. The plugin's default fallback is `base` (home). Offline
reload of `/decoder/` must be the decoder. `check-base` fails if `dist/sw.js`
or the Workbox runtime beside it carries a navigation fallback, requires every
page (except 404), every file at the top of `public/` (icons, favicon, manifest)
and every shipped font in the precache, and
fails if any precached URL has no file in `dist/` (the `404/` entry did exactly
that and kept the service worker from installing until 2026-10-31; offline did
not work in production before then). The share images, the 404 page and unused
font subsets are left out of the precache.

`registerType: 'autoUpdate'`, but `Base.astro` passes `onNeedReload`, so after a
deploy the page shows "A new version is ready. Reload" instead of reloading
itself mid-use. The same layout shows a one-time notice when a `writeJson` call
fails (storage blocked or full) — `STORAGE_BLOCKED_EVENT` in `lib/storage.ts` —
and a `<noscript>` line. Its strings are read from the dictionaries on the
server and rendered into the HTML.

**The installed app opens on "This week" when it holds data (2026-12-11).**
`public/manifest.webmanifest` sets `start_url` to `./open/` and `id` to `/`.
The `id` is the one installed copies already had (without an `id`, browsers
derive it from `start_url`, so moving `start_url` alone would make them a
different app). `/open/` (`src/pages/open.astro`) is a noindex page outside
the sitemap that holds one inline script: when `display-mode: standalone`
matches (or iOS's `navigator.standalone`) and `switchkarle.this-week.v1` holds
a valid `startedOn`, it calls `location.replace` to `../this-week/`, or
`../hi/this-week/` when `switchkarle.lang.v1` is `hi`; in every other case to
`../`, the home page, as before. Only a launch from the home screen or app
list reaches `/open/`, so the home page and every in-app "Home" tap are
unchanged. Paths are relative, so the base path needs no copy. Astro hashes
the inline scripts it meets before writing the CSP meta, and a page's body
comes after that, so the page registers its script's hash itself with
`Astro.csp.insertScriptHash`, computed from the same string it renders.
`/open/` is precached like every page, so an offline launch works.
`src/data/thisWeek.test.ts` pins the manifest and the two key names in the
script; `e2e/this-week.spec.ts` runs the redirect with a stand-in `matchMedia`
(Playwright cannot install a PWA). An app installed before this change picks up
the new `start_url` when the browser next refreshes the manifest; reinstalling
does it at once.

Fonts: only Inter's latin file plus a 1 KB subset holding the rupee sign
(`src/assets/fonts/inter-rupee-wght-normal.woff2`); see `src/index.css`.

## i18n

`en.ts` is canonical. `hi.ts` is the frozen chrome (no-regression via
`hi-freeze.json`). `hi-suite.ts` fills every remaining English key. Combined
Hindi must be 1:1 with English. Language follows the URL: `/hi/<slug>/` vs
`/<slug>/`. The EN/HI toggle navigates to the sibling path.

In the browser only the page's language is downloaded: `src/i18n/index.ts`
reads `<html lang>` and loads `en.ts` or `hi-dictionary.ts` (`hi` + `hiSuite`)
with a top-level `await`, which finishes before any island hydrates. On the
server and in tests both load. This saves about 30 KB gzipped on English pages
and 23 KB on Hindi ones.

**Hindi on (since 2026-12-03).** `HINDI_ON` in `src/data/site.ts` is true:
every page shows the language switch, and the share block shares the page in
its own language. It was off from 2026-11-19 to the Hindi pass of 2026-12-03,
which translated the 353 strings written meanwhile and deleted
`en-baseline.json`. `src/i18n/hi-pending.ts` stays as a safety valve and must
be empty (`i18n.test.ts`): a key listed there would show in English on a Hindi
page rather than as a raw key.

## Privacy

See `PRIVACY.md`. Sanctioned data leaving the device: user pastes a prompt into
their own AI tab; user exports JSON (the tracker's board export, or the
footer's "Back up or restore", `src/lib/backup.ts`, which writes every
`switchkarle.*` key to one file on the device and restores from it); user
downloads a share image.

**"Send this to a friend" (2026-11-28).** `ShareBlock` (rendered by `Shell`
between `<main>` and the footer, English pages only) on home, step pages, the
plan and tool pages: WhatsApp (`wa.me`), LinkedIn (`share-offsite`, only where
the phone has no share sheet, because it opens a public post), Copy link, and
the phone's share sheet. Links are built by `shareLinks()` in `src/lib/share.ts`
from `SITE` + `BASE` + the path: no query string, no tracking tags, nothing typed
or stored. The one hash kept is a What to say situation. Plain links only: no
counter, no third-party script.

Local-first is the **default**, not the boundary — that changed on 2026-08-30.
User data may leave the device only to deliver a feature the user explicitly
turned on, only to a destination Kalpit controls, and only while it stays on.
No feature does today: the profile fixer (below) builds a prompt for the
user's own AI and sends nothing. No third-party analytics. No IndexedDB. No
salary in URLs.

### The profile fixer: a prompt for the user's own AI

Shipped 2026-11-26 as a server tool, switched to own-AI mode on 2026-12-03
before launch (`docs/DECISIONS.md`): free models we could host scored 5/10 in
the launch eval, a strong model 8/10 with the same rules. Slug
`fix-my-profile`, stage 1, the applying step's lead since 2026-12-11.

- `src/engine/profileFix.ts` (pure, golden-tested): `cleanResume` strips the
  name (and later copies of it), phones, emails, links, labelled and
  unlabelled addresses, date of birth, PAN, Aadhaar, family and declaration
  lines, and reports what it removed. It looks for the name in the first six
  lines, alone or before a title ("Arjun Mehta | Data Analyst"), using words
  from the email address and `nameHints` (file name, biggest PDF text); without
  a hint it takes only a first line that reads like a name and has no job-title
  word. `cleanJobPost` runs only the inline
  rules on a pasted job post.
- `src/prompts/profileFix.ts`: `profilePrompt` builds the whole paste: the
  rules (prompt v3 from the eval), the cleaned resume, the role and the job
  post.
- The page sends nothing. It shows Copy prompt, Open ChatGPT and Open Gemini,
  the prompt itself behind "See exactly what you will paste", where each
  part goes, the notice-period answer and a share link.
- `src/lib/resumeFile.ts` reads PDF (`pdfjs-dist`) and Word (`mammoth`) in the
  browser, loaded only when a file is picked. `joinRuns` rebuilds PDF lines
  and spaces from where each text run sits, because pdf.js's own line marks
  glue a right-hand name onto the address and break lines mid-sentence.
- `src/lib/ocr.ts` reads scanned PDFs (pages drawn by pdf.js, first three)
  and photos (JPG, PNG, WebP) with Tesseract (`tesseract.js`, LSTM-only SIMD
  core, English `best_int` model), all served from this site and loaded only
  when a scan is picked. The model is copied to `dist/ocr/eng.traineddata.gz`
  by `ocrModel` in `astro.config.mjs` because Tesseract asks for it by name;
  the service worker skips the `resume-ocr`, worker and core chunks and never
  matches `.gz`. `cacheMethod: 'none'`: nothing is kept in IndexedDB. `astro.config.mjs` puts both in
  `resume-pdf`/`resume-docx` chunks and the service worker skips them, so no
  visitor downloads them by opening the site.
- `src/engine/profileAnswer.ts` (pure, tested on real answers): `readAnswer`
  finds each part of the AI's answer by prompt v4's numbered headings, known
  by their words, with or without code fences or markdown. `AnswerSteps.tsx`
  turns a pasted answer into one step per profile field: text, Copy, where it
  goes, a character count against `PART_LIMITS`, a Done tick held only in
  memory.
- `src/engine/resumeFile.ts` (pure, tested): `buildResume` fills the
  `[Name]`, `[Phone]`, `[Email]`, `[City]` blanks of the resume the AI wrote
  with what the person typed, drops chat lines and markdown, and lists blanks
  left. `ResumeCard.tsx` portals the result into `<body>` as `.resume-print`;
  `index.css` shows only it while `body.print-resume` prints, and the phone
  saves it as PDF.
- The island keeps nothing in storage (no `storageKey`): a resume does not
  belong in a browser that may be an employer's.
- `e2e/fixer.spec.ts` checks the copied prompt has no name, phone, email or
  link, that no request leaves the page, plus the PDF and Word readers.

### Interview prep: prompts for the user's own AI

Added 2026-12-11 (`docs/DECISIONS.md`). Slug `interview-prep`, stage 2, route
`/interview-prep/` and `/hi/interview-prep/`. Not a question bank and no model
call: the page fills prompts and the person runs them in their own AI.

- `src/prompts/interviewPrep.ts`: `INTERVIEW_TEMPLATES`, four `PromptTemplate`s
  (research, STAR stories, what the round covers, questions to ask back).
  `PromptContext` in `templates.ts` gained three optional fields only these use:
  `round`, `jobPost` (cut to `JOB_POST_MAX_CHARS`, wrapped in `<job_post>` as
  data) and `lang` (Hinglish on the Hindi page). They are not in Prompt
  Studio's `TEMPLATES`.
- `src/tools/interview-prep/index.tsx` renders them with Prompt Studio's
  exported `TemplateCard`, under a form that opens empty (rule 1): company,
  role, round, job description. Then a five-item "Before the call" list whose
  CTC item links to the `expected-ctc` situation via `toolHref`.
- Prefill from the tracker: `interviewPrepHref(cardId, lang?)` in
  `src/lib/interviewPrepHref.ts` builds `/interview-prep/?card=<id>`
  (`CARD_PARAM`). The id is the card's random UUID; anything not shaped like
  an id is dropped. After hydration the page reads the board with
  `tracker/store.ts` `load()` and fills company and role from the matching
  card (`cardFor`). Company and role never enter the URL.
- Nothing is written: no `storageKey`, no `save()`. The job description lives
  only in the textarea.
- `e2e/interview-prep.spec.ts` checks EN and HI render empty, the copied prompt
  carries what was typed, the card prefill, and that nothing is sent or saved.

### The referral finder: steps, a private list, messages to copy

Built 2026-12-11, slug `referral-finder`, stage 1. Depends on the direction
changes in PR #184 and PR #185. It never fetches, reads or
automates LinkedIn (PRODUCT rule 14): it shows the steps with LinkedIn's own
filter names (Current company, Past company, School, Degree of connections,
from LinkedIn Help "Search for people on LinkedIn", read 2026-12-11) and one
plain link to `https://www.linkedin.com/` that the person taps. The link carries
no query string: a target company or a college in a URL would land in browser
history (PRIVACY.md, "Salary or personal data in URLs").

- `src/tools/referral-finder/messages.ts`: `buildMessage` fills the
  ex-colleague, alumni and stranger templates (`referral-finder.msg.*` in the
  dictionaries) with company, role, the person's name, the shared company or
  college and the job link; a blank stays as a visible `[bracket]`.
  `NOTE_LIMIT` is LinkedIn's 200-character connection-note limit (LinkedIn
  Help, "Personalize invitations to connect", read 2026-12-11); the page shows
  the count and warns past it.
- `src/tools/referral-finder/store.ts`, key **`switchkarle.referral.v1`**:
  `{ company, role, college, pastCompany, job, people: [{ id, name, tie,
  status, note }] }`, where `tie` is `colleague | alumni | stranger` and
  `status` is `not-asked | asked | referred | declined`. It holds names of
  other people the person typed. Written only after a real edit (the island
  echoes on mount, so the boot-echo skip applies); erased and backed up by the
  `switchkarle.*` prefix sweep with no list to update. A damaged saved row is
  dropped on read rather than crashing the page.
- Opens empty on its first question (PRODUCT rule 1): no steps or message until
  a company is typed, and the list starts empty with one line on what to add.

### Three tools persist raw sensitive text, indefinitely, in plaintext

Recorded 2026-09-05. Decided 2026-09-05: keep the default, say so in copy.

| Tool | Key | What is written |
|---|---|---|
| `redactor` | `switchkarle.redactor.v1` | the **un-redacted** pasted text — payslip or offer, PAN and Aadhaar included |
| `bond-scanner` | `switchkarle.bond.v1` | the pasted bond / non-compete clause |
| `resignation-letter` | `switchkarle.resignation.v1` | the resignation draft |

All three persist by the same default as every other tool — `writeJson` on every
keystroke, no expiry. The redactor is the sharp case: its whole purpose is
stripping identifiers out of a payslip before the user shares it, and it kept an
unstripped copy on a disk that on a work machine belongs to the employer, with
nothing on screen saying so.

**Fixed by disclosure, not by architecture.** `redactor.textHint`,
`bond-scanner.textHint` and the new `resignation-letter.formHint` now say the
text is saved on this device only, and never uploaded — true before and now
said. No storage behaviour changed. An in-memory-only mode or a session-only
toggle both remain open if a future decision wants them; `src/lib/storage.ts` is
the choke point most surfaces already route through
(`form16-shock`, `PromptStudio`, `tracker/store.ts` and `defaults.ts` bypass it
directly; so do `data/plan.ts` for its `removeItem`, `lib/erase.ts`,
`lib/backup.ts` and the language key in `i18n/index.ts`), so that switch is smaller than it looks. `notice-buyout` was on that
list until the current-job record removed its raw `localStorage` read.

### Nothing is written until the user types, and everything can be erased

Shipped 2026-09-05. Two halves of one promise.

**The erase control.** `src/lib/erase.ts`, surfaced by
`src/components/EraseData.tsx` in the footer (every page, via `Shell`) and in
the tracker's button row. It sweeps every `switchkarle.*` key by prefix and
never calls `localStorage.clear()`: until 2026-10-31 the site shipped from an
origin it did not own alone (`kalpit.me/switch-karle/`), where `clear()` would
have taken a neighbouring project's data with it, and the prefix sweep stays the
rule. Scanning the prefix also means a tool added
later is erased without anyone updating a list — a list would drift, and a key a
drifted list missed is a saved salary number the user was told had been erased.

Every key is read back after the delete, because a private-mode or quota-locked
browser can accept `removeItem` and keep the value. The dialog reports what
actually went and names what survived. A successful erase reloads the page:
every tool holds its draft in React state and would write it back on the next
keystroke.

Scope is `localStorage`. The PWA precache holds site assets, not user input, and
re-registers on the next load — whether erase should also clear it is open and
Kalpit's call.

**Untouched defaults are not persisted.** Every tool boots by reading its key and
echoing what it loaded straight back, so opening a tool used to write its own
example numbers to disk before the user typed anything. The home page then rendered
`<Tracker />`, so every visitor to the front page got a key written to a disk
their employer owns, having asked for nothing — and the erase button re-seeded
storage on the very reload it triggered.

`src/lib/storage.ts` now tracks this **by shape, not by value**: the first write
after a boot read that found nothing does not create the key. A value comparison
was tried and rejected — it only works for the ~10 tools that pass their real
default as the `readJson` fallback; the other ~13 read with a `null` fallback and
build their default themselves, so half the app would have kept re-seeding while
appearing fixed. `src/tracker/store.ts` and `src/data/defaults.ts` apply the same
rule for the two keys that bypass `writeJson`.

**The trade, and the trap it sets.** Storage cannot tell an echo of a computed
default from a real edit, so the skip is spent on the *first* save after a boot
read, whatever it carries. That is safe only because every tool echoes on mount.
A tool that saves only on an explicit user action would lose that first action.
`releaseBootEcho(key)` exists for a tool that deliberately does not echo:
`src/tools/decoder/index.tsx` holds its write back when seeded from a tracker
card ("a suggestion, not a decision"), and without the release its user's first
edit was silently dropped — found by verification, not by a failing test.

**If you add a tool:** echo your draft on mount like every existing tool does, or
call `releaseBootEcho` and say why. `src/data/defaults.test.ts` pins this.

### Current-job pay has one home

Built 2026-09-06 (PR #39, merged). `src/data/currentJob.ts`, key `switchkarle.current-job.v1`,
seven optional fields: `monthlyBasic`, `monthlyBasicDA`, `monthlyGross`,
`noticePeriodDays`, and — added by the door, 2026-09-07 — `joinDate`,
`workWeekDays` (5 or 6) and `coveredByAct`. The last three are facts about the
employer, so they live here rather than in the plan; `sanitise` validates
per-field for them, because the old "finite number above zero" test dropped an
ISO date for being a string and `coveredByAct: false` for being falsy. Adding
optional fields is backward compatible and needs no key version bump. Basic and
basic+DA never cross-seed — gratuity is on basic +
DA as a floor of the Code's "wages" (source: the VERIFIED marker in `src/engine/gratuity.ts`), every other tool uses plain basic raw, and one shared field
would hand a DA-drawing employee's wrong number to whichever tool read it.

Reads and writes: `notice-buyout` (monthlyBasic, monthlyGross), `gratuity`
(monthlyBasicDA → `lastDrawnBasicDA`, and `workWeekDays`), `leave-encashment` and `fnf-checker`
(monthlyBasic), `resignation-letter` and `notice-tracker` (noticePeriodDays).
Seed-only: `notice-buyout`'s `unservedDays` (a starting point the user then
negotiates down) and `fnf-checker`'s `monthlyGross` (what the F&F sheet
*claims*, not a fact about the job).

**Shared and seed-only are not the same fill, and mixing them destroys data.**
`fillFromCurrentJob` takes both maps and a `hasSavedDraft` flag. A shared field
is written back on every keystroke, so the record always holds the latest value
typed anywhere and overlaying it on a saved draft is how "type it once" works.
A seed-only field is never written back, so the record cannot know what the user
typed here — overlaying it on a saved draft puts a stale number back on every
visit and overwrites the user's on the next save effect. Both cases shipped in
review and were caught in a browser: notice-buyout reset a negotiated 10 unserved
days to the contractual 60, and F&F replaced the claimed gross with the real one,
which made the tool audit the sheet against itself and report no gap.
`src/data/currentJob.test.ts` pins the rule; a source test in
`src/tools/currentJob.test.ts` pins that those two fields stay under `seedOnly`.

On boot each tool overlays the record on its saved draft or fixture, so for a
shared field the latest value typed anywhere wins everywhere. Fixtures are
empty since 2026-12-03, so a record-filled field never sits beside an invented
one: the tool waits until every field its answer needs is filled.

The record never echoes on mount, so `loadCurrentJob` calls `releaseBootEcho` on
every read — without it, the first value typed into any of the six tools would
be silently dropped, the trap described above.

### The home page, and the plan record

The home page is `src/tools/home/`, which keeps `data-tool="home"` on its
wrapper (`check:base` asserts `dist/index.html` is the home island). Since
2026-11-19 it holds no form: a headline, the privacy badge, "Which step are you
at?" and five cards to `/start/<id>/` (`data/doors.ts`), then three quiet rows
(laid off → F&F check; all tools, counted by `visibleToolCount()`; the maker).
A saved resign date shows one strip below the cards, read in an effect. The
plan (`src/tools/plan/`, built 2026-09-07) lives on `/resign-date/`.

Three screens since 2026-11-07 (polish batch 8): the three questions with their
dates recomputed live beside them, then the dates and the trades to pick a
resign date from, then the recap. The work-week fork is asked on screen one and
only when the answer changes a date (`weekChangesADate` in
`src/tools/plan/fork.ts`); a press that cannot go on names the missing answer
under its field. Since 2026-11-28 a tap on a work week, once the other answers
are valid, goes straight to the second screen, as "See my options" does
(`submitQuestions(week)` takes the week tapped). The line under the gratuity
date names the plain five-year date (join date + 60 months) beside it. "What this is worth" opens one basic + DA field inside the
recap and answers with `gratuity()` on the plan's last working day; the figure
lives on the current-job record, never the plan.

| Record | Key | Holds |
|---|---|---|
| `src/data/currentJob.ts` | `switchkarle.current-job.v1` | facts about the employer: pay, `noticePeriodDays`, `joinDate`, `workWeekDays`, `coveredByAct` |
| `src/data/plan.ts` | `switchkarle.plan.v1` | what the plan invented: `reason`, `hikeCreditMonth` + `hikeCreditYear`, `resignDate`, `lookingSince`, `ticks`, `companies`, `hasBond`, `calendarAddedOn` |
| `src/data/thisWeek.ts` | `switchkarle.this-week.v1` | the "This week" screen: `startedOn` (the day Start was tapped), `week` (the Monday the ticks belong to), `ticks` (action id to the ISO day ticked). No company, role or number |
| `src/tools/fnf-checker/index.tsx` | `switchkarle.fnf.v1` | the F&F checker's draft: dates, basic, gross, unpaid leave, notice recovery, the gratuity toggle, the two mail names, and since 2026-11-28 `mode` (`checker` or `estimate`, written when the person taps a choice, or as `estimate` on their first edit after arriving from the laid-off page) and `leaveDays` (estimate mode) |

**The F&F checker has two modes (2026-11-28).** "I have HR's settlement
sheet" is the checker as it always was: `auditFnF`, claimed against
recomputed, the dispute mail. "I don't have it yet" runs `estimateFnF` in
`src/engine/fnf.ts`: the final month's salary (gross × day of the month ÷
days in that month, the `final-month-salary` convention), gratuity worked out
whatever the checker's toggle says, unused leave at basic ÷ 30 (gross only,
via `leaveEncash`), less unpaid leave; the total is the sum of the rounded
lines, and the page names what it leaves out (notice pay, severance, bonus,
reimbursements). Estimate mode hides the notice recovery, the gratuity toggle,
the mail names and the mail, and shows a "what to ask HR for in writing" card.
Its receipt is `FNF_MODE_SOURCES.estimate` in `src/data/sources.ts`. With no
saved `mode`, the island opens in estimate mode when `document.referrer` is
this origin's `/start/laid-off/` (or `/hi/start/laid-off/`), otherwise in the
checker; it reads the referrer itself, so `Base.astro`'s inline script and its
CSP hash are unchanged. A draft saved before 2026-11-28 loads as before: the
default fills `leaveDays`, and an absent or unknown `mode` stays unset.
Since 2026-12-03 it opens on empty dates and figures and shows no answer until
all four are filled in; switching mode does not change that.

**One home per fact, and it is load-bearing.** A join date in both records is
how someone types it once and sees two different gratuity dates.
`src/tools/plan.test.ts` reads the component's source and fails if any
`savePlan` call mentions a current-job field. **No money is in the plan record at
all** — the `dates.ics` file is built from it and may land in a work calendar.

The plan record does **not** echo its draft on mount: it is written from
discrete answers (submitting the three questions, tapping a trade, tapping
"start looking", saving a reason, downloading `dates.ics`), never from continuous typing. So `loadPlan`
calls `releaseBootEcho` for the reason the section above gives — left armed, the
skip would swallow the session's first real save, which for a first-time visitor
is their resign date.

`src/engine/switchCalendar.ts` is the arithmetic: cliffs, `earliestCleanDate`,
the trades, and the backward plan from a chosen date. Pure, UTC, ids not English,
and it never sees a rupee. `gratuityEligibilityDate` in `src/engine/gratuity.ts`
reuses the existing `FAST_PATH_DAYS` constant under the same VERIFIED marker —
no second source and no new statutory number — but counts it in WORKING days
(`nthWorkingDayFrom` in `src/engine/dates.ts`) from the fourth anniversary,
since s.54(B)(a) counts days actually worked. `src/lib/ics.ts` is a pure string
builder for `dates.ics`, all-day events, no `VALARM` (Google Calendar drops
custom alarms on import), and its link comes from `SITE` + `BASE` rather than a
literal.

**Plan dates reach the tools** (2026-11, UX-15, UX-16). `src/data/planDates.ts`
reads both records through `loadPlan` and `loadCurrentJob` and returns the join
date, the resign date and — only when the notice period is known too — the
derived last working day. It never writes. `seedFromPlan` places them in a
tool's draft on a first visit only (a saved tool draft wins, exactly like a
`seedOnly` field above), and `stillFromPlan` says which of them the draft still
holds, which drives the "From your plan" line (`PlanDatesNote`). Readers:
`resignation-letter` and `notice-tracker` (resign date), `gratuity` and
`fnf-checker` (join date, last working day). The last working day rests on the
count in `lastWorkingDay()` (resignation date + notice, the resignation day left out; the courts' default since 2026-11-28, was + notice − 1), a convention, so those two tools add the
`last-working-day` source to their receipt whenever they show a plan-derived
one. Gratuity shows the "From your plan" line with its form, so it is there
before the answer; the answer waits for basic + DA as well as both dates.
`src/data/planDates.test.ts` and `src/tools/journeyLinks.test.ts` pin this.

**Notice buyout's "Work it out from dates"** (2026-12-19) is a reader too, and
writes nothing new. Its resignation date seeds from the notice tracker's own
draft (`switchkarle.notice.v1`, the date the person did resign on), else the
plan's through `loadPlanDates`; the notice period from the current-job record,
else the tracker. `unservedFromDates()` in `src/engine/noticeBuyout.ts` counts
from `lastWorkingDay()`, so the two tools never disagree, and the receipt adds
`last-working-day` while a date is shown. "Use" fills the existing
`unservedDays`; the helper's three fields are not saved.

Erase needs no change for the new key: `src/lib/erase.ts` sweeps the
`switchkarle.` prefix. `erasePlan()` is the narrower door behind "start over",
which must not take six other tools' saved pay figures with it.

### This week: the weekly routine while applying

Built 2026-12-11 (`docs/DECISIONS.md`). Slug `this-week`, stage 1, on the
main "Next" chain between the tracker and Prompt Studio. Five actions, each 15
minutes or less (`WEEKLY_ACTIONS` in `src/data/thisWeek.ts`), shown as a
plain list before anything is saved. Each links to a tool where one exists
(tracker, the recruiter follow-up and expected CTC situations, the profile
fixer); `src/data/thisWeek.test.ts` fails on a slug missing from the
registry. Start writes the key; ticks and unticks write it again. Nothing else
does: like the plan record it never echoes on mount, so `loadThisWeek` calls
`releaseBootEcho`. The week maths is `src/engine/week.ts` (pure, local
calendar days, Monday first): the week number counts from the week of
`startedOn`, and ticks show only while `week` is this week's Monday, so a new
week starts clear and the first tick replaces the old ones. No history is
kept. Erase and backup cover the key by the `switchkarle.` prefix.

"A reminder every Monday" downloads `this-week.ics`: one all-day event on the
first Monday on or after today, `RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=12`, linking
to `/this-week/` (or `/hi/this-week/`). `src/lib/ics.ts` builds it: an event
with `weeklyCount` gets an `RRULE` whose `BYDAY` is the start date's weekday,
a count from 1 to 52 (a series must end), and a UID without the date, so a
later download updates the series instead of adding one. Still `VALUE=DATE`,
so it floats to the user's own Monday with no `TZID`, and still no `VALARM`.

## Shoulder-surfing: Notes mode removed 2026-08-30, replacement in backlog

Notes mode was a nav toggle that renamed the site to "Notes", set the tab title
to "Notes", greyed the accent colours, and hid four elements marked
`stealth-hide`: the tagline, the privacy badge, the home kicker, and the
example board.

It was removed because it did not do the job it implied. The tracker itself
stayed fully visible: real company names, LPA chips, stage words like "Offer"
and "Decided", and after the stage doorways shipped, tool names including
"Resignation letter". The URL still read `switch-karle`, and the nav still read
"Decoder". A disguise that leaves the incriminating half on screen is worse than
none, because someone may rely on it.

The four elements that were marked, i.e. the ones that name the job switch
outright in chrome rather than in user data, are recorded above in case that
list is useful again. It is not the list a real version would need.

**What a real version looks like, when it is built.** The requirement Kalpit set
is a browser-level panic switch: one keypress or one browser button, no
in-page menu, screen clear immediately. Design notes for whoever picks it up:

- The trigger must not be a control on the page. Reaching for a nav button is
  the tell. A global key handler, or a browser extension or bookmarklet, keeps
  the hand movement ambiguous.
- Cover the data, not the branding. Company names, salary figures, and stage
  labels are what gives it away; the site name is the least of it.
- Restoring must need a deliberate act, so a glance at a covered screen cannot
  uncover it.
- The tab title, the favicon, and the URL are all part of the surface. A
  same-origin static site cannot change its own URL, which is the honest ceiling
  on how far an in-page version can go and part of why the extension route is
  the real answer.
- **One candidate mechanism**, salvaged 2026-09-05 from a deleted strategy doc
  and recorded as an option, not a spec: double-tap `Escape` under 400ms, or
  `Alt+Q`, as the trigger; swap `document.title` and the favicon to something
  unremarkable; require a different, deliberate combo to restore. It does not
  solve the URL-and-history problem above, which stays the ceiling.

Until that ships, the site makes no shoulder-surfing claim anywhere in copy.

## The board, and filling it from a mailbox

The application tracker lives at `/tracker/`, one row on the "Applying"
step page and on `/tools/`. Three pieces, in dependency order.

Each card links to tools for its stage (`data/stageActions.ts`, "Tools for
this:"). Since 2026-12-11: Researching → referral finder, expected CTC;
Applied → profile fixer (labelled `tracker.doorway.applied.fix-my-profile`),
follow-up; Interviewing → interview prep, expected CTC. The interview prep link
is `interviewPrepHref(app.id, lang)`, so the page fills company and role from
the card on this device and the URL carries only the card's id.

**Follow-up dates (2026-12-18).** An open card in Applied or Interviewing
shows one line: "Follow up on [day]?" with "In 7 days" and a date picker
(`FollowUpLine` in `components/Tracker.tsx`). Nothing is set until a tap. The
day is `followUpOn` (ISO) on the card in `switchkarle.tracker.v1`; `load()`
drops a value that is not a real date and keeps the card
(`withValidFollowUp`). This week reads the board and lists every follow-up due
by Sunday, overdue first (`dueFollowUps` in `src/tracker/followUp.ts`), each
linked to the recruiter follow-up script; Done there clears `followUpOn` on
the card. The This week record itself still holds no company. Rivals and the
idea copied: `docs/rivals/tracker.md`.

**`src/tracker/store.ts`** owns everything that persists. `save()` returns a
boolean rather than throwing, because a board that shows unsaved work as saved
is the worst failure this app has. `load()` validates every entry it reads, not
just the array shape — an application carrying a stage the board cannot render
used to crash the page on load, and because the entry was already persisted,
every refresh crashed again. Restore splits into `parseBackup` (validate),
`restoreAll` (replace) and `mergeBackup` (add without removing), so the UI can
describe a backup before acting on it. Both snapshot first and one undo restores
the exact prior board. Merge deliberately leaves the saved Decoder offer alone:
the button says it keeps everything, and silently replacing that offer would
make the sentence false.

**`src/engine/ingest.ts`** turns a pasted payload into candidate cards. Pure,
so `today` is a parameter. Deduplication keys on normalised company **plus**
role — company alone merged three genuinely different jobs at one consultancy.
Normalisation keeps letters, numbers and combining marks in any script; letters
alone turned every Devanagari name into the empty string and dropped real
applications as duplicates. Dates are parsed strictly and never guessed:
`14/07/2026` is refused, because day-first and month-first are
indistinguishable and a wrong guess writes a wrong date into someone's record.
An empty string or a null means absent, not unreadable. Rows reading as closed
are flagged, never dropped — there is no rejected stage and inventing one is a
product decision.

**`src/prompts/sweep.ts`** is the prompt the user runs in their own
Gmail-connected AI. English literal, not i18n keys, matching
`src/prompts/templates.ts`: it is content handed to a third party, not UI
chrome. Its shape is set by measurement, not taste — a 60-day window because
recall was about 66% at one month and 26% at a year, five separate searches
because one sender filter missed roughly a quarter of real applications, and an
explicit instruction not to count, because these assistants cannot count items
in a mailbox and will confidently guess.

**`src/engine/coverage.ts`** answers how far behind the board is. It reports
when the last sweep ran and how far back it reached, and nothing more. **No
percentage, no score, no progress bar** — the app does not know what it missed,
and claiming a number here would be worse than saying nothing. The UI shows the
gap in days and, always, the sentence saying job boards cap what they put in a
confirmation email.

Nothing in any of this makes a network call. The user pastes, and that is the
whole transfer.

## Statutory constants

Ship with goldens. A constant's status lives beside its code:

- `CANDIDATE` — plausible, unverified; UI flags it where it matters.
- `VERIFIED: <date> | Source: <primary URL> §<n> | FY:` — checked against the
  named Act, notification, or official PDF. Never from a blog or another AI.
- Flip a status only with the primary source in hand. Do not AI-fix numbers.

| Item | Where | Status |
| --- | --- | --- |
| Rebate citation s.156 ITA 2025 (was s.157/"Act 2026"); s.157 = arrears only | `src/engine/tax.ts`, i18n how-computed strings | **VERIFIED 2026-08-23** (ITA 2025 PDF) |
| SD + PT deduction §19 · 80C cap §123 · new regime §202 | `src/engine/tax.ts`, `src/engine/salary.ts` comments | VERIFIED 2026-08-23 (ITA 2025 PDF) |
| FY 2026-27 slabs, rebate amounts, cess, surcharge | `src/engine/tax.ts` | Golden-tested; last verified 2026-07-20 |
| Gratuity: eligibility §53(1) + §54 (190/240-WORKING-day rule, days actually worked under §54(B)(a) and its Explanation, not calendar days), payable years §53(2) Expl.3, 10-employee First Schedule | `src/engine/gratuity.ts`, `src/engine/dates.ts` (`workingDaysBetween`, `nthWorkingDayFrom`) | VERIFIED 2026-09-27 (Code on Social Security, 2020 PDF + S.O. 5319(E)). Was PGA 1972, repealed 21-Nov-2025. Public holidays/unearned leave not modelled: date shown is the earliest possible |
| Gratuity ₹20L cap (Code §53(3), "as may be notified") | `src/engine/gratuity.ts` `GRATUITY_CAP` | **VERIFIED 2026-11-28** (Code §164(2)(a) carries S.O. 1420(E) of 29-Mar-2018 over; MoLE FAQ 30.12.2025 Q12 "currently ₹ 20 lakhs"). Tax side: ITA 2025 §19 Table Sl. 5 still names the repealed 1972 Act; General Clauses Act §8(1) reads it as the Code's §53 |
| Gratuity base: basic + DA, a floor of the Code's "wages" (§2(88) 50% add-back) | `src/engine/gratuity.ts` | **VERIFIED 2026-11-28 as a floor** (Code §2(88); MoLE FAQs 30.12.2025 and 16.03.2026). Add-back not computed: whether a plain "special allowance" counts is not settled |
| Layoff pay: 15 days' average pay per completed year (part over 6 months = a year), one year's service, one month's notice or wages in lieu (IR Code §70(a)-(b)); "worker" only (§2(zr): not managerial/admin, not a supervisor over ₹18,000); base basic + DA, a floor of §2(zq) wages | `src/engine/retrenchment.ts`, `src/engine/fnf.ts` `estimateFnF` | **VERIFIED 2026-12-03** (Industrial Relations Code, 2020 Gazette text, labour.gov.in; ₹18,000 not raised per MoLE FAQ compilation 25.10.2026 Q154/Q189). ÷30 per day is a convention (`retrenchment-day`); 240-day deeming (§66) and the re-skilling fund (§83) not modelled |
| Punjab State Development Tax ₹2,400 | `src/engine/professionalTax.ts` | VERIFIED 2026-08-23 (PSDT Act 2018); other listed states stay ₹0 + `PT_AMOUNT_UNVERIFIED` by design |
| Karnataka professional tax ₹2,500/year | `src/engine/professionalTax.ts` | **VERIFIED 2026-09-28** (Karnataka Act No. 33 of 2025, in force 1 April 2025) |
| EPF 12% / ₹25,000 wage ceiling | `src/engine/salary.ts` | **VERIFIED 2026-09-27** (S.O. 5109(E), 17 Sep 2026) |
| Gratuity accrual 4.81% of basic | `src/engine/salary.ts` | Candidate |
| Leave encashment exempt to ₹25,00,000, resignation and retirement alike (s.19(1) Sl.14 + s.536(2) + Notification 31/2023); D.P. Malhotra (Bom HC) on "retirement ... or otherwise" covering resignation | `src/engine/leaveEncash.ts` | **VERIFIED 2026-09-28** (ITA 2025 PDF + CBDT Notification No. 31/2023). Two limbs (30 days/year of service; 10 months' average salary) not computed — named in the verdict, can only lower the exempt amount |
| HRA exemption three limbs (Rule 279, Income-tax Rules, 2026) | `src/engine/salary.ts` `hraExemptionAnnual` | **VERIFIED 2026-09-27** (Income-tax Rules, 2026, G.S.R. 198(E)) |
| Joining-bonus tax delta (gross-repay convention) · repayment in a later year | `src/engine/clawback.ts` | Gross repay: convention. Later-year repayment: **VERIFIED 2026-11-28** (tribunal authority: ITAT Delhi 24-Feb-2026, ITAT Mumbai 28-Sep-2026 reduce the repayment year's salary; tax already paid is not refunded) |
| ESOP perquisite at exercise: (FMV on exercise − amount paid) × shares, s.17(1)(d) + s.17(4)(h) ITA 2025 | `src/engine/esop.ts` | **VERIFIED 2026-11-28** (ITA 2025 as amended by the Finance Act 2026, ICAI April 2026 edition: unchanged; Rule 15(6)(d) merchant-banker FMV for unlisted shares). Start-up deferral s.392(3)/s.289(3) — 60 months, sale, or leaving the job — not modelled |
| PF five-year rule (Sch. XI Pt A para 8, earlier transferred service counts under para 8(2)) · TDS 10% at ₹50,000+ (s.392(7)), 20% without PAN (s.397(2)(b)) · interest after exit taxable year by year (para 2(g)) | `src/engine/epf.ts` | **VERIFIED 2026-10-24**; interest after exit **VERIFIED 2026-11-28** (Sch. XI Pt A para 2(g); ITAT Bangalore 2017, ITAT Lucknow 2014). **No TDS rupee computed.** Tenure counts this employer only |
| EPFO claim time limits: a complete claim settled within 30 days, a deficiency told within 20 (EPF Scheme 1952, para 72, last sub-paragraph; its penalty sentence says 20 days) | `src/engine/joining.ts` | **VERIFIED 2026-12-03** (EPFO web copy of the Scheme, updated 1 Dec 2026) |
| Tamil Nadu (Chennai) ₹2,500 · Telangana ₹2,400 · Assam ₹2,496 · Puducherry ₹2,500 professional tax | `src/engine/professionalTax.ts` | **VERIFIED 2026-10-24** (GCC press release 04.08.2026; odishatax.gov.in rate chart; tgct.gov.in First Schedule; Assam Taxation Dept. schedule w.e.f. 15-10-2014; Puducherry Act No. 4 of 2017 + G.O.Ms. 24/F3/2017). TN was ₹2,190, AS and PY were ₹0. TN is Chennai's rate; other TN local bodies set their own |
| Odisha ₹0 (repealed from 1 Apr 2026) · Madhya Pradesh ₹2,500 · Bihar ₹2,500 (income above ₹10 lakh) · Sikkim ₹2,400 professional tax | `src/engine/professionalTax.ts` | **VERIFIED 2026-11-28** (Odisha Ordinance 02 of 2026, Gazette Extraordinary No. 1496, 21 Apr 2026; MP Act 20 of 2018 Schedule; Bihar Act 2011 Schedule entry 3; Sikkim Act 5 of 2006 Schedule 1(iv), as enacted). OD was ₹2,500 (₹2,400 before 2026-10-24); BR and SK were ₹0 |
| Relocation PT table | `src/engine/professionalTax.ts`, `src/engine/relocation.ts` | Incomplete by design (unverified states → ₹0: JH, CG, ML, TR, Other). MH, GJ, AP, WB, KL figures not primary-verified; see the file header for what was and was not reached |
| Form 16 combined: one standard deduction per person (s.19(1) Sl. 2, s.15(2)) · advance-tax interest s.404/s.424/s.425 (not computed) | `src/engine/form16.ts` | **VERIFIED 2026-11-28** (ITA 2025 as amended by the Finance Act 2026) |
| Old Form 12B is Form No. 122 (Rule 204(1)) | `src/engine/taxDeclaration.ts`, form16-shock and tax-declaration copy | **VERIFIED 2026-11-28** (Income-tax Rules, 2026) |
| When money owed on leaving is due: wages within two working days (counted from the last working day, Mon–Fri), gratuity within 30 days, interest if late | `src/engine/noticeTracker.ts` (`moneyDueAfter`) | **VERIFIED 2026-12-03** (Code on Wages 2019 s.17(2), s.45; Code on Social Security 2020 s.56(3)–(5)) |
| Final month's salary in F&F estimate mode: gross × day of the month of the last working day ÷ days in that month | `src/engine/fnf.ts` (`estimateFnF`) | **Convention** 2026-11-28 (`final-month-salary`): no statute fixes how a part month is paid; separate from the unpaid-leave ÷ 30 |
| Notice pay: no GST (Circular 178 para 7.5; Madras HC GE T&D 2019) | `src/engine/noticeBuyout.ts` | **VERIFIED 2026-11-28** (`notice-pay-tax`) |
| Leave against notice needs the employer's agreement (Delhi HC, Adarsh Kalhia v. WAPCOS, W.P.(C) 8328/2026, para 15) | `src/engine/noticeBuyout.ts` | **VERIFIED 2026-12-19** (`leave-against-notice`; read on indiankanoon.org, the court's own portal not reached) |
| Gratuity at 4 years + 190/240 days | `src/engine/gratuity.ts` | **Unsettled in law**: Madras, Kerala and Calcutta High Courts yes; Karnataka no. Shown as `unsettled` |
| Decoder in-hand (uses the engine) | `/decoder/` | Shipped; inherits row statuses above |

What the user sees of this table comes from `src/data/sources.ts`: one entry per rule, copied from the
markers above, rendered as the receipt under each statutory verdict (`Receipt` in `src/components/ui.tsx`),
the footer chip (oldest and newest verified date) and `/sources/`. Every receipt is `compact` (the Decoder since 2026-11-13, every tool since 2026-11-28): one line
(how many documents, checked between which dates) with the same list, open review points included, behind a tap. Change a marker, then its entry;
`src/data/sources.test.ts` fails if a statutory tool has none. Stale engine should look stale.

A `VERIFIED` marker records that a number matches a document. It does not
record that the document is still law, and on 21 November 2025 one stopped
being. `src/engine/repealedLaw.test.ts` guards that one repeal.

## Gates

The commands that must pass before a pull request are listed once, in
`AGENTS.md` ("Commands"). `.github/workflows/ci.yml` runs them on every pull
request (jobs `check` and `e2e`); `pages.yml` repeats `check` before a deploy
and then runs the production smoke test. See `DEPLOY.md`.
