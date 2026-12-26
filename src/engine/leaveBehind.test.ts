import { describe, expect, it } from 'vitest'
import { leaveBehind } from './leaveBehind'

describe('leaveBehind (hand-derived goldens)', () => {
  it('adds every amount and rounds the ask up to the next ₹1,000', () => {
    // 4,00,000 + 1,80,000 + 1,50,000 + 69,230 + 0 = 7,99,230 → ask 8,00,000.
    const r = leaveBehind({ shares: 400000, bonus: 180000, payback: 150000, buyout: 69230, other: 0 })
    expect(r.status).toBe('ok')
    expect(r.total).toBe(799230)
    expect(r.ask).toBe(800000)
    expect(r.items.map((x) => x.id)).toEqual(['shares', 'bonus', 'payback', 'buyout'])
  })
})
