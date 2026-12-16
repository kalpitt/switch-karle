/**
 * The link-preview ("share") cards: one 1200x630 image per English page that
 * people are likely to send (decided 2026-11-28, thread "Make Switch Karle easy
 * to share"). This function is the one list of them. `Base.astro` reads it to
 * pick a page's og:image, `ogCards.test.ts` checks it against
 * `scripts/og-cards.json` (the text each PNG was drawn with), and
 * `scripts/make-og-images.mjs` draws the PNGs from that JSON.
 *
 * Pages not listed (about, privacy, terms, sources, the 404) use the `default`
 * card, or `default-hi.png` on a Hindi page. Since 2026-12-16 every Hindi twin
 * of a listed page has its own Hindi card too (`public/og/hi/<name>.png`), so a
 * Hindi link shared on WhatsApp previews in Hindi. Text comes from the
 * dictionaries only, never typed here.
 */
import { en } from '../i18n/en'
import { hiDictionary } from '../i18n/hi-dictionary'
import { PAGE_DOOR_IDS, doorPath } from './doors'
import { PLAN_PAGE, TOOLS_PAGE, islandTools } from './tools'

export interface OgCard {
  /** File name under `public/og/p/`, without `.png`. */
  name: string
  /** The page's `slug` prop in `Base.astro` (`''` for the home page). Absent for `default`. */
  slug?: string
  title: string
  /** One line under the title. Absent on the default card. */
  sub?: string
  pill: string
  /** Set on a Hindi card only; drawn with a Devanagari font to `public/og/hi/<name>.png`. */
  lang?: 'hi'
}

const DICTS = { en, hi: hiDictionary } as const

const string = (lang: 'en' | 'hi', key: string): string => {
  const v = DICTS[lang][key]
  if (!v) throw new Error(`ogCards: missing ${lang} string ${key}`)
  return v
}

export const DEFAULT_CARD = 'default'

/** A page's card file name from its `slug` prop: `start/offer` → `start-offer`, home → `home`. */
export const cardName = (slug: string): string => (slug === '' ? 'home' : slug.replace(/\//g, '-'))

/** One language's page cards: English with the default card first, Hindi without it. */
function pageCards(lang: 'en' | 'hi'): OgCard[] {
  const s = (key: string) => string(lang, key)
  const pill = s('og.pill')
  const card = (slug: string, title: string, sub: string): OgCard =>
    lang === 'hi' ? { name: cardName(slug), slug, title, sub, pill, lang } : { name: cardName(slug), slug, title, sub, pill }
  return [
    ...(lang === 'en' ? [{ name: DEFAULT_CARD, title: s('app.tagline'), pill }] : []),
    card('', s('home.headline'), s('og.home.sub')),
    card(TOOLS_PAGE, s('toolsPage.title'), s('og.tools.sub')),
    card(PLAN_PAGE, s('planPage.seoTitle'), s('og.plan.sub')),
    ...PAGE_DOOR_IDS.map((id) => card(doorPath(id), s(`door.${id}.name`), s(`og.door.${id}.sub`))),
    ...islandTools().map((t) => card(t.slug, s(t.titleKey), s(t.descKey))),
  ]
}

export function ogCards(): OgCard[] {
  return [...pageCards('en'), ...pageCards('hi')]
}

/** Where a card's PNG lives, under `public/`. */
export const cardFile = (c: OgCard): string =>
  c.name === DEFAULT_CARD ? 'og/default.png' : c.lang === 'hi' ? `og/hi/${c.name}.png` : `og/p/${c.name}.png`

/** FNV-1a, 32 bit, as 8 hex characters. Changes whenever a card's text changes. */
/**
 * Bump when the card's look changes in `scripts/make-og-images.mjs` without its
 * text changing, so the image URL changes and platforms drop their cached copy.
 */
export const CARD_STYLE = 1

export function cardVersion(c: OgCard): string {
  const text = [CARD_STYLE, c.title, c.sub ?? '', c.pill, ...(c.lang ? [c.lang] : [])].join('\n')
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

/** The path (under the site base) of the card for a page, with its cache-busting version. */
export function ogImagePath(slug: string | undefined, lang: 'en' | 'hi', noindex = false): { path: string; alt: string | null } {
  const cards = ogCards()
  const found = !noindex && slug !== undefined ? cards.find((c) => c.slug === slug && (c.lang ?? 'en') === lang) : undefined
  if (lang === 'hi' && !found) return { path: 'og/default-hi.png', alt: null }
  const c = found ?? cards.find((x) => x.name === DEFAULT_CARD)!
  const sep = c.lang === 'hi' ? '।' : '.'
  return {
    path: `${cardFile(c)}?v=${cardVersion(c)}`,
    alt: c.sub ? `${c.title}${/[.?!।]$/.test(c.title) ? '' : sep} ${c.sub}` : `Switch Karle: ${c.title}`,
  }
}
