import { describe, expect, it } from 'vitest'
import { parseINRInput } from './money'

describe('parseINRInput', () => {
  it('accepts raw digits and Indian-grouped strings', () => {
    expect(parseINRInput('1200000')).toBe(1_200_000)
    expect(parseINRInput('12,00,000')).toBe(1_200_000)
    expect(parseINRInput('₹12,00,000')).toBe(1_200_000)
  })

  it('rejects junk rather than guessing', () => {
    expect(parseINRInput('foo')).toBeNaN()
    expect(parseINRInput('L')).toBeNaN()
    expect(parseINRInput('-1')).toBeNaN()
  })
})
