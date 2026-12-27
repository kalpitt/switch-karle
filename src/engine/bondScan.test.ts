import { describe, expect, it } from 'vitest'
import { scanBondClause } from './bondScan'

describe('scanBondClause', () => {
  it('flags original-certificate retention', () => {
    const flags = scanBondClause(
      'You shall deposit original degree certificates with HR for the duration of the bond.',
    )
    expect(flags.map((f) => f.id)).toContain('original-certificates')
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
    'In the event of resignation before 24 months, an amount of Rs 1,00,000 shall be payable by you.',
    'If you leave the company before completing 24 months of service, a sum of Rs. 2,00,000 is recoverable.',
  ])('flags a minimum-service clause with a payment: %s', (clause) => {
    expect(scanBondClause(clause).map((f) => f.id)).toContain('training-bond')
  })

  it('flags a bond in an offer that also has a joining bonus', () => {
    const flags = scanBondClause('Joining bonus Rs 1,00,000. If you resign within two years you will pay the company Rs. 3,00,000.')
    expect(flags.map((f) => f.id)).toContain('training-bond')
  })

  it.each([
    // A joining bonus paid back is a clawback (its own tool), not a bond.
    'If you resign within 12 months of joining, you will repay the joining bonus of Rs. 1,00,000.',
    'If you leave within one year, the sign-on bonus must be returned in full.',
    // Notice, not a bond.
    'If you resign, you will serve a notice period of 60 days or pay salary in lieu of notice.',
    'hello',
    // Ordinary offer-letter wording: "leave" as a noun, a minimum service for gratuity, a CTC figure.
    'Your annual CTC is Rs. 18,00,000. Unused leave must be taken within 12 months.',
    'Your annual CTC is Rs. 18,00,000. Gratuity is payable after a minimum service of five years.',
    'Leave encashment is paid at Rs. 2,000 a day for up to 30 days of leave within a year.',
    'You will be on probation for 6 months. Your annual CTC is Rs. 18,00,000, payable monthly.',
    'Employees who resign before completing 1 year will not be paid the retention bonus of Rs. 1,00,000.',
    'If you resign within 6 months, please return your laptop. Your CTC is Rs. 18,00,000.',
    'Maternity leave of 26 weeks is paid. Employees must take leave within 12 months of earning it.',
    // The company paying the employee is not a bond.
    'If you resign, the company will pay your dues of Rs. 50,000 within two months.',
  ])('does not flag: %s', (clause) => {
    expect(scanBondClause(clause).map((f) => f.id)).not.toContain('training-bond')
  })
})
