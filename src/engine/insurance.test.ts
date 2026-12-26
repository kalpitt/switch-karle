import { describe, expect, it } from 'vitest'
import { insuranceGap } from './insurance'

describe('insuranceGap', () => {
  it('15 calendar days later is 14 uncovered days without personal cover', () => {
    const r = insuranceGap({
      lastWorkingDay: '2026-08-31',
      newJoinDate: '2026-09-15',
      hasPersonalCover: false,
    })
    expect(r.uncoveredDays).toBe(14)
    expect(r.uncovered).toBe(true)
  })
})
