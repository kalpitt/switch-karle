import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { cardName, cardVersion, ogCards, ogImagePath } from './ogCards'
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

  it('cover home, tools, the plan, every step page and every tool page, once each', () => {
    const names = cards.map((c) => c.name)
    expect(new Set(names).size).toBe(names.length)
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
    const now = cards.map(({ name, title, sub, pill }) => ({ name, title, sub, pill }))
    const was = drawn.map(({ name, title, sub, pill }) => ({ name, title, sub, pill }))
    expect(was, `A card's text changed, so its preview image is out of date. ${REDRAW}`).toEqual(now)
  })

  it('each have an image on disk', () => {
    for (const c of cards) {
      const file = c.name === 'default' ? 'public/og/default.png' : `public/og/p/${c.name}.png`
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
    expect(ogImagePath('gratuity', 'hi').path).toBe('og/default-hi.png')
    expect(cardName('start/laid-off')).toBe('start-laid-off')
  })
})
