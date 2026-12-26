import { describe, expect, it } from 'vitest'
import { scanBondClause } from './bondScan'

describe('scanBondClause', () => {
  it('empty text is clean', () => {
    expect(scanBondClause('')).toEqual([])
    expect(scanBondClause('   ')).toEqual([])
  })

  it('flags original-certificate retention', () => {
    const flags = scanBondClause(
      'You shall deposit original degree certificates with HR for the duration of the bond.',
    )
    expect(flags.map((f) => f.id)).toContain('original-certificates')
  })

  it('flags a post-exit non-compete', () => {
    const flags = scanBondClause(
      'After leaving the company you shall not join any competitor in India for 12 months.',
    )
    expect(flags.map((f) => f.id)).toContain('post-exit-noncompete')
  })

  it('flags a training bond and liquidated damages', () => {
    const flags = scanBondClause(
      'A service bond of Rs 2,00,000 applies. Liquidated damages of Rs 50,000 if you resign in probation.',
    )
    expect(flags.map((f) => f.id)).toContain('training-bond')
    expect(flags.map((f) => f.id)).toContain('liquidated-damages')
  })

  it('does not treat ordinary notice-in-lieu as a bond', () => {
    const flags = scanBondClause(
      'You will be required to pay salary in lieu of the unserved notice period. Please sign and return this offer.',
    )
    expect(flags.map((f) => f.id)).not.toContain('training-bond')
    expect(flags.map((f) => f.id)).not.toContain('original-certificates')
  })

  // 2026-12-26 hand check: real bonds worded without "bond" or "liquidated damages" got the green tick.
  it.each([
    'If you resign within two years of joining, you will pay the company Rs. 3,00,000.',
    'You agree to a minimum service period of 18 months. If you leave before that, you shall reimburse the Company Rs. 1,50,000 towards training costs.',
    'Should you leave the organisation before completing 24 months, you will be liable to pay ₹2,00,000.',
    'In case of separation within 3 years, the employee shall refund the training cost of INR 1,00,000.',
  ])('flags a minimum-service clause with a payment: %s', (clause) => {
    expect(scanBondClause(clause).map((f) => f.id)).toContain('training-bond')
  })

  it.each([
    // A joining bonus paid back is a clawback (its own tool), not a bond.
    'If you resign within 12 months of joining, you will repay the joining bonus of Rs. 1,00,000.',
    'If you leave within one year, the sign-on bonus must be returned in full.',
    // Notice, not a bond.
    'If you resign, you will serve a notice period of 60 days or pay salary in lieu of notice.',
    'hello',
  ])('does not flag: %s', (clause) => {
    expect(scanBondClause(clause).map((f) => f.id)).not.toContain('training-bond')
  })
})
