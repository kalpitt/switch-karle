import { describe, expect, it } from 'vitest'
import { GUIDES } from './guides'
import { SOURCES } from './sources'
import { DOORS_DIR, PLAN_PAGE, toolBySlug } from './tools'
import { PAGE_DOOR_IDS } from './doors'

const isDoorPage = (to: string) => PAGE_DOOR_IDS.some((id) => `${DOORS_DIR}/${id}` === to)

describe('GUIDES', () => {
  for (const [current, guide] of Object.entries(GUIDES)) {
    describe(current, () => {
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
    })
  }
})
