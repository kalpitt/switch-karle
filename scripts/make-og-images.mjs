// Draws the link-preview ("share") images: one 1200x630 PNG per card in
// scripts/og-cards.json — public/og/p/<name>.png, and public/og/default.png for
// pages without a card of their own. Each must stay under 100 KB.
//
// The card list and its text live in src/data/ogCards.ts (from the dictionary).
// When a title or description changes, the drift test fails; then run:
//
//   UPDATE_OG=1 npx vitest run src/data/ogCards.test.ts && node scripts/make-og-images.mjs
//
// Not part of the build, so the build never needs a browser. If the bundled
// Playwright cannot find its browser, pass CHROMIUM=/path/to/chromium.
// Set OG_SHEET=/some/dir to also write a contact sheet of every card there.
//
// Hindi cards (lang "hi", since 2026-12-16) go to public/og/hi/<name>.png and
// draw Devanagari with Noto Sans Devanagari, the font the site itself serves.
// public/og/default-hi.png (Hindi pages without a card) is not redrawn here.
import { mkdirSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const root = fileURLToPath(new URL('..', import.meta.url))
const MAX_BYTES = 100 * 1024
// OG_LANG=hi (or en) draws only that language's cards, so the other PNGs stay byte for byte.
const cards = JSON.parse(readFileSync(`${root}scripts/og-cards.json`, 'utf8')).filter(
  (c) => !process.env.OG_LANG || (c.lang ?? 'en') === process.env.OG_LANG,
)

const inter = pathToFileURL(`${root}node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2`).href
const deva = pathToFileURL(
  `${root}node_modules/@fontsource-variable/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-wght-normal.woff2`,
).href
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

function html({ title, sub, pill, lang }) {
  // The default card has no sub-line: its title (the tagline) gets the room.
  // Devanagari breaks under negative letter-spacing, so Hindi cards keep it at 0.
  const hi = lang === 'hi'
  return `<!doctype html><html lang="${hi ? 'hi' : 'en'}"><head><meta charset="utf-8"><style>
  @font-face { font-family: 'Inter'; src: url('${inter}') format('woff2'); font-weight: 100 900; }
  @font-face { font-family: 'Deva'; src: url('${deva}') format('woff2'); font-weight: 100 900; unicode-range: U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+20A8, U+20B9, U+25CC, U+A830-A839, U+A8E0-A8FF; }
  ${hi ? '.title, .sub, .pill { font-family: "Inter", "Deva", sans-serif; letter-spacing: 0 !important; } .title { line-height: 1.25 !important; } .sub { line-height: 1.4 !important; }' : ''}
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 1200px; height: 630px; }
  body { background: #faf7f2; color: #1c1917; font-family: 'Inter', sans-serif;
         -webkit-font-smoothing: antialiased; position: relative; overflow: hidden; }
  .wrap { position: absolute; inset: 0; padding: 64px 80px 0; }
  .brand { display: flex; align-items: center; gap: 20px; }
  .brand svg { width: 64px; height: 64px; }
  .word { font-size: 42px; font-weight: 800; letter-spacing: -0.02em; }
  .word span { font-weight: 600; color: #57534e; }
  .title { margin-top: ${sub ? 52 : 60}px; font-size: 64px; line-height: 1.12; font-weight: 800; letter-spacing: -0.025em;
           max-width: 1040px; text-wrap: balance; }
  .sub { margin-top: 22px; font-size: 34px; line-height: 1.3; font-weight: 500; color: #44403c; max-width: 1000px; text-wrap: pretty; }
  .foot { position: absolute; left: 80px; right: 80px; bottom: 60px; display: flex; align-items: center; justify-content: space-between; }
  .pill { display: inline-flex; align-items: center; gap: 12px; background: #eaf5ea; color: #2f7d32;
          border-radius: 999px; padding: 12px 24px; font-size: 26px; font-weight: 700; }
  .pill i { width: 12px; height: 12px; border-radius: 50%; background: #2f7d32; }
  .url { font-size: 28px; font-weight: 700; color: #57534e; }
  .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 14px; background: #e8590c; }
  </style></head><body><div class="wrap">
    <div class="brand">
      <svg viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#e8590c"/>
        <rect x="96" y="196" width="320" height="120" rx="60" fill="#ffffff" fill-opacity="0.28"/>
        <circle cx="336" cy="256" r="76" fill="#ffffff"/></svg>
      <div class="word">Switch <span>Karle</span></div>
    </div>
    <p class="title">${esc(title)}</p>
    ${sub ? `<p class="sub">${esc(sub)}</p>` : ''}
  </div>
  <div class="foot"><span class="pill"><i></i>${esc(pill)}</span><span class="url">switchkarle.fyi</span></div>
  <div class="bar"></div></body></html>`
}

/** Shrinks the sub-line until it fits two lines; fails if the text cannot fit at all. */
async function fit(page, name, hasSub) {
  const result = await page.evaluate((hasSub) => {
    const lines = (el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight))
    const title = document.querySelector('.title')
    const sub = document.querySelector('.sub')
    const foot = document.querySelector('.foot').getBoundingClientRect().top
    let size = 34
    if (hasSub) {
      while (lines(sub) > 2 && size > 28) {
        size -= 1
        sub.style.fontSize = `${size}px`
      }
    }
    const bottom = (hasSub ? sub : title).getBoundingClientRect().bottom
    return { titleLines: lines(title), subLines: hasSub ? lines(sub) : 0, size, gap: foot - bottom }
  }, hasSub)
  const maxTitle = hasSub ? 2 : 3
  if (result.titleLines > maxTitle || result.subLines > 2 || result.gap < 24) {
    throw new Error(`${name}: text does not fit (${JSON.stringify(result)}). Shorten it.`)
  }
  return result
}

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {})
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
mkdirSync(`${root}public/og/p`, { recursive: true })
mkdirSync(`${root}public/og/hi`, { recursive: true })
const shots = []
for (const card of cards) {
  await page.setContent(html(card), { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  const m = await fit(page, card.name, Boolean(card.sub))
  const raw = await page.screenshot({ type: 'png' })
  shots.push(raw)
  const out = `${root}public/og/${card.name === 'default' ? 'default' : `${card.lang === 'hi' ? 'hi' : 'p'}/${card.name}`}.png`
  await sharp(raw).png({ palette: true, colours: 64, compressionLevel: 9, effort: 10 }).toFile(out)
  const size = statSync(out).size
  console.log(`${out.slice(root.length)}  ${size} bytes  title ${m.titleLines} lines, sub ${m.subLines} at ${m.size}px`)
  if (size > MAX_BYTES) throw new Error(`${card.name} card is ${size} bytes, over ${MAX_BYTES}`)
}
await browser.close()

if (process.env.OG_SHEET) {
  // Four across at a third of full size, for a person to look over every card at once.
  const w = 400, h = 210, cols = 4
  const rows = Math.ceil(shots.length / cols)
  const tiles = await Promise.all(shots.map((s) => sharp(s).resize(w, h).png().toBuffer()))
  const sheet = sharp({ create: { width: cols * w + (cols + 1) * 10, height: rows * h + (rows + 1) * 10, channels: 3, background: '#888' } })
  const file = `${process.env.OG_SHEET}/og-contact-sheet.png`
  await sheet
    .composite(tiles.map((input, i) => ({ input, left: 10 + (i % cols) * (w + 10), top: 10 + Math.floor(i / cols) * (h + 10) })))
    .png()
    .toFile(file)
  console.log(`contact sheet: ${file}`)
}
