import { describe, expect, it } from 'vitest'
import { taxDeclaration } from './taxDeclaration'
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

describe('taxDeclaration', () => {
  it('new-regime 24L KA: HRA proofs are not useful even if the user claims them', () => {
    const r = taxDeclaration({
      offer: {
        ...base,
        old: { rentPaidMonthly: 50_000, metro: true, deduction80CExtra: 0, deduction80D: 0 },
      },
      claimingHra: true,
      extra80C: false,
    })
    expect(r.recommendedRegime).toBe('new')
    expect(r.hraExemptionAnnual).toBe(480_000)
    expect(r.hraUseful).toBe(false)
    expect(r.proofIds).not.toContain('hra')
    expect(r.proofIds).toContain('form12b')
    expect(r.proofIds).toContain('form16-prev')
    expect(r.proofIds).not.toContain('80d')
    expect(r.form16DelayNote).toBe(true)
  })

  it('omits HRA proofs when the user is not claiming HRA', () => {
    const r = taxDeclaration({
      offer: {
        ...base,
        old: { rentPaidMonthly: 50_000, metro: true, deduction80CExtra: 0, deduction80D: 0 },
      },
      claimingHra: false,
      extra80C: false,
    })
    expect(r.proofIds).not.toContain('hra')
  })

  it('lists 80D proofs only when 80D is on the offer', () => {
    const none = taxDeclaration({ offer: base, claimingHra: false, extra80C: false })
    const some = taxDeclaration({
      offer: { ...base, old: { rentPaidMonthly: 0, metro: false, deduction80CExtra: 0, deduction80D: 25_000 } },
      claimingHra: false,
      extra80C: false,
    })
    expect(none.proofIds).not.toContain('80d')
    expect(some.proofIds).toContain('80d')
  })

  it('includes 80C proof only when extra 80C is on', () => {
    const off = taxDeclaration({ offer: base, claimingHra: false, extra80C: false })
    const on = taxDeclaration({ offer: base, claimingHra: false, extra80C: true })
    expect(off.proofIds).not.toContain('80c')
    expect(on.proofIds).toContain('80c')
  })

  // 2026-12-26 hand check: with "I will claim HRA" off, the page still showed ₹4,80,000 exempt and
  // compared the regimes as if it would be claimed. Not claiming it is the same as paying no rent.
  it('not claiming HRA: no exemption, and the old regime is worked out without rent', () => {
    const renting = { ...base, old: { rentPaidMonthly: 50_000, metro: true, deduction80CExtra: 0, deduction80D: 0 } }
    const noRent = { ...base, old: { rentPaidMonthly: 0, metro: true, deduction80CExtra: 0, deduction80D: 0 } }
    const off = taxDeclaration({ offer: renting, claimingHra: false, extra80C: false })
    expect(off.hraExemptionAnnual).toBe(0)
    expect(off.proofIds).not.toContain('hra')
    const without = taxDeclaration({ offer: noRent, claimingHra: true, extra80C: false })
    expect(off.breakdown.oldRegime).toEqual(without.breakdown.oldRegime)
    expect(off.recommendedRegime).toBe(without.recommendedRegime)
    // Claimed, the same offer keeps its exemption: min(4,80,000 HRA, 6,00,000 − 96,000, 50% of 9,60,000).
    expect(taxDeclaration({ offer: renting, claimingHra: true, extra80C: false }).hraExemptionAnnual).toBe(480_000)
  })
})
