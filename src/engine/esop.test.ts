/**
 * Perquisite = (FMV on exercise − amount paid) × shares: Income-tax Act, 2025
 * s.17(1)(d) with s.17(4)(h), VERIFIED 2026-10-24 (see esop.ts). FMV method
 * for unlisted shares and start-up deferral are outside these goldens.
 */
import { describe, expect, it } from 'vitest'
import { esopReality } from './esop'

describe('esopReality — s.17(1)(d) / s.17(4)(h) perquisite', () => {
  it('1000 shares @ strike ₹10, FMV ₹110 → perq ₹1L; taxOnPerq at ₹18L new regime', () => {
    const r = esopReality({
      shares: 1_000,
      strike: 10,
      fmv: 110,
      cliffMonths: 12,
      vestMonths: 48,
      liquid: true,
      taxableIncomeWithoutPerq: 1_800_000,
      regime: 'new',
    })

    expect(r.perquisitePerShare).toBe(100)
    expect(r.perquisiteTotal).toBe(100_000)
    expect(r.exerciseCost).toBe(10_000)
    // computeTax(₹19L) − computeTax(₹18L) new regime
    expect(r.taxOnPerq).toBe(20_800)
    expect(r.cashNeeded).toBe(30_800)
    expect(r.underwater).toBe(false)
    expect(r.postExitWindowNote).toBe(false)
  })

  it('underwater grant: perquisite 0, cashNeeded is still the strike cost', () => {
    const r = esopReality({
      shares: 1_000,
      strike: 110,
      fmv: 10,
      cliffMonths: 12,
      vestMonths: 48,
      liquid: true,
      taxableIncomeWithoutPerq: 1_800_000,
      regime: 'new',
    })
    expect(r.perquisiteTotal).toBe(0)
    expect(r.taxOnPerq).toBe(0)
    expect(r.underwater).toBe(true)
    expect(r.cashNeeded).toBe(110_000)
  })
})
