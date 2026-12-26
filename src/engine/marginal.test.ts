import { describe, expect, it } from 'vitest'
import { marginalRate } from './marginal'

describe('marginalRate — extracted from computeTax', () => {
  it('a 20% new-regime slab interior is 20% plus 4% cess', () => {
    // ₹18L sits in the ₹16–20L 20% slab, well above rebate marginal-relief.
    expect(marginalRate(1_800_000, 'new')).toBeCloseTo(0.20 * 1.04, 10)
  })
})
