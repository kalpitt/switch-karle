import { describe, expect, it } from 'vitest'
import { runway } from './runway'

// Hand-derived. Runway = savings ÷ monthly fixed costs, in whole rupees
// (savings rounded down, costs rounded up). Whole months are rounded down;
// what is left over is shown as days, a month counted as 30 days, also
// rounded down. Every rounding goes the way that never overstates the runway.
describe('runway (savings ÷ monthly fixed costs)', () => {
  it('3,00,000 on 60,000 a month: exactly 5 months', () => {
    expect(runway(300_000, 60_000)).toEqual({ status: 'ok', months: 5, days: 0 })
  })

  it('negative, blank (NaN) or infinite figures are invalid', () => {
    const invalid = { status: 'invalid', months: 0, days: 0 }
    expect(runway(-1, 60_000)).toEqual(invalid)
    expect(runway(300_000, -60_000)).toEqual(invalid)
    expect(runway(Number.NaN, 60_000)).toEqual(invalid)
    expect(runway(300_000, Number.NaN)).toEqual(invalid)
    expect(runway(Number.POSITIVE_INFINITY, 60_000)).toEqual(invalid)
    expect(runway(300_000, Number.POSITIVE_INFINITY)).toEqual(invalid)
  })
})
