import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { cardVersion, ogCards } from './ogCards'

const root = fileURLToPath(new URL('../../', import.meta.url))
const jsonPath = `${root}scripts/og-cards.json`
const REDRAW = 'Run: UPDATE_OG=1 npx vitest run src/data/ogCards.test.ts && node scripts/make-og-images.mjs'

describe('link-preview cards', () => {
  const cards = ogCards()

  // UPDATE_OG=1 rewrites the JSON the generator draws from; the PNGs then need redrawing.
  if (process.env.UPDATE_OG) {
    writeFileSync(jsonPath, `${JSON.stringify(cards.map((c) => ({ ...c, v: cardVersion(c) })), null, 2)}\n`)
  }

  it('match the text the images were drawn with', () => {
    const drawn = JSON.parse(readFileSync(jsonPath, 'utf8')) as Array<{ name: string; title: string; sub?: string; pill: string }>
    const drawnOf = (all: Array<{ name: string; title: string; sub?: string; pill: string; lang?: string }>) =>
      all.map(({ name, title, sub, pill, lang }) => ({ name, title, sub, pill, lang }))
    const now = drawnOf(cards)
    const was = drawnOf(drawn)
    expect(was, `A card's text changed, so its preview image is out of date. ${REDRAW}`).toEqual(now)
  })
})
