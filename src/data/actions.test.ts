import { describe, expect, it } from 'vitest'
import { ACTIONS, visibleActions } from './actions'
import { TOOLS } from './tools'

describe('the ten actions', () => {
  it('every tool: target is a real registry slug', () => {
    const slugs = new Set(TOOLS.map((t) => t.slug))
    for (const a of ACTIONS) {
      if (a.where.startsWith('tool:')) expect(slugs.has(a.where.slice(5))).toBe(true)
    }
  })
})

describe('visibleActions', () => {
  const START = '2027-03-23'

  it('renders no outbound action when both unlock conditions are false', () => {
    const v = visibleActions({ hasBond: true }, '2026-09-06', START)
    expect(v.shown.filter((a) => a.visibility === 'outbound')).toEqual([])
  })
})
