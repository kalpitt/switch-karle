import { describe, expect, it } from 'vitest'
import { parseINRInput } from './money'

describe('parseINRInput', () => {
  it('blank is 0', () => {
    expect(parseINRInput('')).toBe(0)
    expect(parseINRInput('   ')).toBe(0)
  })

  it('accepts raw digits and Indian-grouped strings', () => {
    expect(parseINRInput('1200000')).toBe(1_200_000)
    expect(parseINRInput('12,00,000')).toBe(1_200_000)
    expect(parseINRInput('₹12,00,000')).toBe(1_200_000)
  })

  it('accepts L / lakh and Cr / crore suffixes', () => {
    expect(parseINRInput('12L')).toBe(1_200_000)
    expect(parseINRInput('12l')).toBe(1_200_000)
    expect(parseINRInput('12 Lakh')).toBe(1_200_000)
    expect(parseINRInput('1.5Cr')).toBe(15_000_000)
    expect(parseINRInput('2 crore')).toBe(20_000_000)
  })

  // 2026-12-26: "24 LPA" in a rupee box read as nothing, and the page kept the old figure.
  it('accepts LPA and lac as lakhs', () => {
    expect(parseINRInput('24 LPA')).toBe(2_400_000)
    expect(parseINRInput('24lpa')).toBe(2_400_000)
    expect(parseINRInput('18.5 LPA')).toBe(1_850_000)
    expect(parseINRInput('12 lac')).toBe(1_200_000)
    expect(parseINRInput('12 lacs')).toBe(1_200_000)
    expect(parseINRInput('LPA')).toBeNaN()
  })

  it('rejects junk rather than guessing', () => {
    expect(parseINRInput('foo')).toBeNaN()
    expect(parseINRInput('L')).toBeNaN()
    expect(parseINRInput('-1')).toBeNaN()
  })
})
