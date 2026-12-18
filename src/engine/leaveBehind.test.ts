import { describe, expect, it } from 'vitest'
import { leaveBehind, type LeaveBehindInput } from './leaveBehind'

const zero: LeaveBehindInput = { shares: 0, bonus: 0, payback: 0, buyout: 0, other: 0 }

describe('leaveBehind (hand-derived goldens)', () => {
  it('adds every amount and rounds the ask up to the next ₹1,000', () => {
    // 4,00,000 + 1,80,000 + 1,50,000 + 69,230 + 0 = 7,99,230 → ask 8,00,000.
    const r = leaveBehind({ shares: 400000, bonus: 180000, payback: 150000, buyout: 69230, other: 0 })
    expect(r.status).toBe('ok')
    expect(r.total).toBe(799230)
    expect(r.ask).toBe(800000)
    expect(r.items.map((x) => x.id)).toEqual(['shares', 'bonus', 'payback', 'buyout'])
  })

  it('keeps an exact thousand as it is', () => {
    const r = leaveBehind({ ...zero, bonus: 250000 })
    expect(r.total).toBe(250000)
    expect(r.ask).toBe(250000)
    expect(r.items).toEqual([{ id: 'bonus', amount: 250000 }])
  })

  it('rounds paise up, so the ask never falls short', () => {
    // 1,000.40 → 1,001 rupees; 0.2 → 1 rupee. Total 1,002 → ask 2,000.
    const r = leaveBehind({ ...zero, other: 1000.4, buyout: 0.2 })
    expect(r.items).toEqual([{ id: 'buyout', amount: 1 }, { id: 'other', amount: 1001 }])
    expect(r.total).toBe(1002)
    expect(r.ask).toBe(2000)
  })

  it('says nothing is left behind when every amount is zero', () => {
    expect(leaveBehind(zero)).toEqual({ status: 'nothing', items: [], total: 0, ask: 0 })
  })

  it('refuses negative, blank and infinite amounts', () => {
    expect(leaveBehind({ ...zero, shares: -1 }).status).toBe('invalid')
    expect(leaveBehind({ ...zero, bonus: Number.NaN }).status).toBe('invalid')
    expect(leaveBehind({ ...zero, other: Number.POSITIVE_INFINITY }).status).toBe('invalid')
  })

  it('refuses an amount above ₹1 lakh crore', () => {
    expect(leaveBehind({ ...zero, shares: 1_00_000_00_00_001 }).status).toBe('too-large')
    expect(leaveBehind({ ...zero, shares: 1_00_000_00_00_000 }).status).toBe('ok')
  })
})
