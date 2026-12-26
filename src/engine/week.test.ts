import { describe, expect, it } from 'vitest'
import { weekStart } from './week'

describe('weekStart: Monday, local calendar day', () => {
  it('crosses the year end: 31 Dec 2026 (Thursday) and 3 Jan 2027 (Sunday) are in the week of 28 Dec', () => {
    expect(weekStart('2026-12-31')).toBe('2026-12-28')
    expect(weekStart('2027-01-01')).toBe('2026-12-28')
    expect(weekStart('2027-01-03')).toBe('2026-12-28')
    expect(weekStart('2027-01-04')).toBe('2027-01-04')
  })
})
