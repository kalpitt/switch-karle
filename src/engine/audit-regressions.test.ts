import { describe, expect, it } from 'vitest'
import { esopReality } from './esop'
import { gratuity } from './gratuity'

/**
 * Every case here was found by an independent review agent auditing the repo
 * slice by slice, and reproduced before the fix. They live together because
 * they share a cause: each was right for the common input and wrong for a
 * perfectly ordinary one beside it.
 */

const grant = {
  shares: 1000,
  strike: 10,
  fmv: 110,
  liquid: true,
  taxableIncomeWithoutPerq: 1_800_000,
  regime: 'new' as const,
  vestCadence: 'annual' as const,
}

describe('annual ESOP vesting counts tranches from the grant, not the cliff', () => {
  it('the common one-year cliff is unchanged', () => {
    const r = esopReality({ ...grant, cliffMonths: 12, vestMonths: 48 })
    expect(r.vestTable.map((row) => row.vestedShares)).toEqual([0, 250, 500, 750, 1000])
  })
})

describe('gratuity offers no flip date when the Act does not cover the employer', () => {
  it('returns null rather than a date already in the past', () => {
    const g = gratuity({
      lastDrawnBasicDA: 50_000,
      joinDate: '2018-01-01',
      exitDate: '2024-01-01',
      coveredByAct: false,
    })
    expect(g.eligible).toBe(false)
    expect(g.flipDate).toBeNull()
  })
})
