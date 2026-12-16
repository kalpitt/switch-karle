import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { cardFile, cardName, cardVersion, ogCards, ogImagePath } from './ogCards'
import { islandTools } from './tools'
import { PAGE_DOOR_IDS } from './doors'

const root = fileURLToPath(new URL('../../', import.meta.url))
const jsonPath = `${root}scripts/og-cards.json`
const REDRAW = 'Run: UPDATE_OG=1 npx vitest run src/data/ogCards.test.ts && node scripts/make-og-images.mjs'

describe('link-preview cards', () => {
  const cards = ogCards()

  // UPDATE_OG=1 rewrites the JSON the generator draws from; the PNGs then need redrawing.
  if (process.env.UPDATE_OG) {
    writeFileSync(jsonPath, `${JSON.stringify(cards.map((c) => ({ ...c, v: cardVersion(c) })), null, 2)}\n`)
  }

  it('cover home, tools, the plan, every step page and every tool page, once each, in English and in Hindi', () => {
    const files = cards.map(cardFile)
    expect(new Set(files).size).toBe(files.length)
    const hiNames = cards.filter((c) => c.lang === 'hi').map((c) => c.name)
    expect(hiNames).toEqual(cards.filter((c) => !c.lang && c.name !== 'default').map((c) => c.name))
    const names = cards.filter((c) => !c.lang).map((c) => c.name)
    expect(names).toEqual(
      expect.arrayContaining([
        'default',
        'home',
        'tools',
        'resign-date',
        ...PAGE_DOOR_IDS.map((id) => `start-${id}`),
        ...islandTools().map((t) => t.slug),
      ]),
    )
  })

  it('match the text the images were drawn with', () => {
    const drawn = JSON.parse(readFileSync(jsonPath, 'utf8')) as Array<{ name: string; title: string; sub?: string; pill: string }>
    const drawnOf = (all: Array<{ name: string; title: string; sub?: string; pill: string; lang?: string }>) =>
      all.map(({ name, title, sub, pill, lang }) => ({ name, title, sub, pill, lang }))
    const now = drawnOf(cards)
    const was = drawnOf(drawn)
    expect(was, `A card's text changed, so its preview image is out of date. ${REDRAW}`).toEqual(now)
  })

  it('each have an image on disk', () => {
    for (const c of cards) {
      const file = `public/${cardFile(c)}`
      expect(existsSync(`${root}${file}`), `${file} is missing. ${REDRAW}`).toBe(true)
    }
  })

  it('pick the right image per page', () => {
    expect(ogImagePath('', 'en').path).toMatch(/^og\/p\/home\.png\?v=[0-9a-f]{8}$/)
    expect(ogImagePath('start/offer', 'en').path).toMatch(/^og\/p\/start-offer\.png\?v=/)
    expect(ogImagePath('gratuity', 'en').alt).toContain('Gratuity')
    // Pages without a card of their own, the 404 and Hindi pages share a default.
    expect(ogImagePath('about', 'en').path).toMatch(/^og\/default\.png\?v=/)
    expect(ogImagePath(undefined, 'en', true).path).toMatch(/^og\/default\.png\?v=/)
    // Hindi twins have Hindi cards; Hindi pages without one keep the Hindi default.
    expect(ogImagePath('gratuity', 'hi').path).toMatch(/^og\/hi\/gratuity\.png\?v=[0-9a-f]{8}$/)
    expect(ogImagePath('gratuity', 'hi').alt).toContain('Gratuity')
    expect(ogImagePath('start/laid-off', 'hi').path).toMatch(/^og\/hi\/start-laid-off\.png\?v=/)
    expect(ogImagePath('about', 'hi').path).toBe('og/default-hi.png')
    expect(ogImagePath(undefined, 'hi', true).path).toBe('og/default-hi.png')
    expect(ogImagePath('gratuity', 'hi').path).not.toBe(ogImagePath('gratuity', 'en').path)
    expect(cardName('start/laid-off')).toBe('start-laid-off')
  })
})
