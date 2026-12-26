import { describe, expect, it } from 'vitest'
import { epfGuide } from './epf'

describe('epfGuide', () => {
  it('under 5 years: withdrawing is the premature trap; transfer is recommended', () => {
    const r = epfGuide({
      intent: 'withdraw',
      joinDate: '2023-04-01',
      exitDate: '2026-03-31',
      dateOfExitMarked: true,
      nameMatchesAadhaar: true,
      dobMatchesAadhaar: true,
    })
    expect(r.completedYears).toBe(2)
    expect(r.continuousFiveYears).toBe(false)
    expect(r.prematureWithdrawalTrap).toBe(true)
    expect(r.recommendedIntent).toBe('transfer')
    expect(r.flags.map((f) => f.id)).toEqual(['prefer-transfer', 'premature-withdrawal', 'interest-after-exit'])
  })
})
