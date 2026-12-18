import { describe, expect, it } from 'vitest'
import { dictionaries } from '../i18n'
import { GUIDES, guideJsonLd, guideKey } from './guides'
import { SOURCES } from './sources'
import { DOORS_DIR, PLAN_PAGE, toolBySlug } from './tools'
import { PAGE_DOOR_IDS } from './doors'

const isDoorPage = (to: string) => PAGE_DOOR_IDS.some((id) => `${DOORS_DIR}/${id}` === to)

describe('GUIDES', () => {
  for (const [current, guide] of Object.entries(GUIDES)) {
    describe(current, () => {
      it('sits on a page that exists', () => {
        expect(toolBySlug(current) !== undefined || isDoorPage(current), current).toBe(true)
      })

      it('has every question, answer and link label in English and Hindi, and no stray link label', () => {
        for (const lang of ['en', 'hi'] as const) {
          const dict = dictionaries[lang]
          expect(dict[`guide.${guide.id}.title`]?.trim(), `${lang} title`).toBeTruthy()
          guide.items.forEach((item, i) => {
            for (const part of ['q', 'a'] as const) expect(dict[guideKey(guide, part, i + 1)]?.trim(), `${lang} ${part}${i + 1}`).toBeTruthy()
            const link = dict[guideKey(guide, 'link', i + 1)]
            if (item.link) expect(link?.trim(), `${lang} link${i + 1}`).toBeTruthy()
            else expect(link, `${lang} link${i + 1} has no item.link`).toBeUndefined()
          })
          expect(dict[guideKey(guide, 'q', guide.items.length + 1)], `${lang}: a question with no item`).toBeUndefined()
        }
      })

      it('links only to pages that exist', () => {
        for (const item of guide.items) if (item.link) expect(toolBySlug(item.link) !== undefined || isDoorPage(item.link) || item.link === PLAN_PAGE, item.link).toBe(true)
      })

      it('rests a legal answer on a traced rule and its primary document', () => {
        for (const item of guide.items) {
          if (item.rests) {
            const entry = SOURCES.find((s) => s.id === item.rests)
            expect(entry, item.rests).toBeDefined()
            expect(['verified', 'convention']).toContain(entry!.status)
          }
          if (item.source) expect(item.source.href).toMatch(/^https:\/\//)
        }
      })

      it('gives FAQ JSON-LD from the same strings, in each language', () => {
        for (const lang of ['en', 'hi'] as const) {
          const ld = guideJsonLd(current, dictionaries[lang], lang) as { mainEntity: { name: string; acceptedAnswer: { text: string } }[] }
          expect(ld.mainEntity).toHaveLength(guide.items.length)
          ld.mainEntity.forEach((q, i) => {
            expect(q.name).toBe(dictionaries[lang][guideKey(guide, 'q', i + 1)])
            expect(q.acceptedAnswer.text).toBe(dictionaries[lang][guideKey(guide, 'a', i + 1)])
          })
        }
      })
    })
  }

  it('gives no JSON-LD on a page without a guide', () => {
    expect(guideJsonLd('gratuity', dictionaries.en, 'en')).toBeUndefined()
  })

  // The answers restate rules already traced; these pin the numbers to the engine's.
  it('states the layoff pay rule as the engine and its source note do', () => {
    const a = dictionaries.en['guide.laid-off.a1']!
    expect(a).toContain('15 days’ average pay for each completed year of service, plus any part of a year over six months')
    expect(a).toContain('240 days worked in the last 12 months')
    expect(dictionaries.en['sourceNote.retrenchment']).toContain('240 days worked in the last 12 months')
    expect(a).toContain('₹18,000 a month')
    expect(dictionaries.en['sourceNote.retrenchment']).toContain('₹18,000 a month')
  })
})
