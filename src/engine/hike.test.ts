import { describe, expect, it } from 'vitest'
import { askHikePct, monthlyWithVariable, realHike } from './hike'
import type { OfferInput } from './types'

const base: OfferInput = {
  ctcAnnual: 2_400_000,
  variableAnnual: 0,
  basicPercent: 40,
  hraPercentOfBasic: 50,
  employerPfInCtc: true,
  gratuityInCtc: false,
  pfOnFullBasic: true,
  noticePeriodDays: 90,
  state: 'KA',
}

describe('realHike', () => {
  it('24L → 31.2L is 30% on paper and ~23% in-hand (KA, PF on full basic, no variable)', () => {
    const r = realHike({
      current: base,
      next: { ...base, ctcAnnual: 3_120_000 },
      variablePayout: 1,
    })
    expect(r.ctcHikePct).toBe(30)
    expect(r.currentRunRateMonthly).toBe(158_713)
    expect(r.nextRunRateMonthly).toBe(195_955)
    expect(r.inHandHikePct).toBeCloseTo(23.465, 3)
    expect(r.regimeFlip).toBe(false)
    expect(r.haircutApplied).toBe(false)
    expect(r.joiningBonusExcluded).toBe(false)
  })

  it('joining bonus does not enter the run-rate', () => {
    const withBonus: OfferInput = {
      ...base,
      joiningBonus: { amount: 200_000, clawbackMonths: 12 },
    }
    const r = realHike({
      current: withBonus,
      next: { ...base, ctcAnnual: 3_120_000, joiningBonus: { amount: 300_000, clawbackMonths: 12 } },
      variablePayout: 1,
    })
    expect(r.joiningBonusExcluded).toBe(true)
    expect(r.ctcHikePct).toBe(30)
    expect(r.currentRunRateMonthly).toBe(158_713)
    expect(r.nextRunRateMonthly).toBe(195_955)
  })

  it('variable haircut at 70% lowers the in-hand hike versus treating variable as certain', () => {
    const current: OfferInput = { ...base, variableAnnual: 240_000 }
    const next: OfferInput = { ...base, ctcAnnual: 3_120_000, variableAnnual: 240_000 }
    const full = realHike({ current, next, variablePayout: 1 })
    const haircut = realHike({ current, next, variablePayout: 0.7 })
    expect(haircut.haircutApplied).toBe(true)
    expect(full.haircutApplied).toBe(false)
    expect(full.ctcHikePct).toBe(haircut.ctcHikePct)
    expect(haircut.currentRunRateMonthly).toBeLessThan(full.currentRunRateMonthly)
    expect(haircut.nextRunRateMonthly).toBeLessThan(full.nextRunRateMonthly)
  })

  // Round 3 floor line: "if no bonus pays at all". With payout 0 the variable
  // drops out entirely, so 26.4L with 2.4L variable runs at the in-hand of
  // 24L fixed and no variable: the same ₹1,58,713 hand-derived above, and
  // 33.6L with 2.4L variable at 31.2L's ₹1,95,955.
  it('payout 0 leaves variable out of both run-rates (the no-bonus floor)', () => {
    const r = realHike({
      current: { ...base, ctcAnnual: 2_640_000, variableAnnual: 240_000 },
      next: { ...base, ctcAnnual: 3_360_000, variableAnnual: 240_000 },
      variablePayout: 0,
    })
    expect(r.currentRunRateMonthly).toBe(158_713)
    expect(r.nextRunRateMonthly).toBe(195_955)
    expect(r.nextRunRateMonthly - r.currentRunRateMonthly).toBe(37_242)
    expect(r.ctcHikePct).toBeCloseTo(27.273, 3)
    expect(r.haircutApplied).toBe(true)
  })
})

describe('monthlyWithVariable (the Decoder\'s "if the variable pays in full" line)', () => {
  const withVariable: OfferInput = { ...base, ctcAnnual: 2_640_000, variableAnnual: 240_000 }

  it('is the fixed in-hand when there is no variable or none pays', () => {
    expect(monthlyWithVariable(base, 1)).toBe(158_713)
    expect(monthlyWithVariable(withVariable, 0)).toBe(158_713)
  })

  // Fixed taxable (new regime) 22,84,800 − 75,000 = 22,09,800: tax 2,52,450
  // + 4% cess. With 2,40,000 more: 24,49,800, tax 3,14,940 + 4% cess. The
  // variable's own tax is 62,490 × 1.04 = 64,990 (to the rupee), so it adds
  // (2,40,000 − 64,990) ÷ 12 = 14,584 a month to 1,58,713.
  it('adds the variable after its own tax, spread over 12 months', () => {
    expect(monthlyWithVariable(withVariable, 1)).toBe(173_297)
  })

  it('matches realHike at the same payout', () => {
    const r = realHike({ current: withVariable, next: withVariable, variablePayout: 1 })
    expect(monthlyWithVariable(withVariable, 1)).toBe(r.currentRunRateMonthly)
    const h = realHike({ current: withVariable, next: withVariable, variablePayout: 0.7 })
    expect(monthlyWithVariable(withVariable, 0.7)).toBe(h.currentRunRateMonthly)
  })
})

describe('askHikePct', () => {
  it('8L current, 10.5L asked is 31% more (31.25 rounded)', () => {
    expect(askHikePct(800_000, 1_050_000)).toBe(31)
  })
  it('an ask below current is negative', () => {
    expect(askHikePct(1_000_000, 900_000)).toBe(-10)
  })
  it('the same number is 0', () => {
    expect(askHikePct(1_200_000, 1_200_000)).toBe(0)
  })
  it('is null until both numbers are typed', () => {
    expect(askHikePct(0, 1_000_000)).toBeNull()
    expect(askHikePct(800_000, 0)).toBeNull()
    expect(askHikePct(Number.NaN, 1_000_000)).toBeNull()
  })
})
