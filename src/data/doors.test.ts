import { describe, expect, it } from 'vitest'
import { DOORS, doorListSections } from './doors'
import { PLAN_PAGE, TOOLS, toolBySlug } from './tools'

describe('the five doors (visitors call them steps)', () => {
  it('lead and list only tools that exist, or the plan page', () => {
    for (const door of DOORS) {
      for (const slug of [door.lead, ...door.also]) {
        expect(slug === PLAN_PAGE || toolBySlug(slug) !== undefined, `${door.id}: ${slug}`).toBe(true)
      }
    }
  })
})

describe('doorListSections (/tools/ rows)', () => {
  it('lists every page tool and every script somewhere', () => {
    const listed = new Set(doorListSections().flatMap((s) => s.rows.flatMap((r) => (r.kind === 'plan' ? [] : r.kind === 'tool' ? [r.tool.slug] : r.situations.map((x) => x.slug)))))
    expect(TOOLS.filter((t) => t.slug !== 'what-to-say' && !listed.has(t.slug)).map((t) => t.slug)).toEqual([])
  })
})
