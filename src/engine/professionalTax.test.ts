import { describe, expect, it } from 'vitest'
import { PROFESSIONAL_TAX_ANNUAL, PROFESSIONAL_TAX_CEILING, PT_AMOUNT_UNVERIFIED } from './professionalTax'

describe('professional tax table', () => {
  it.each(Object.entries(PROFESSIONAL_TAX_ANNUAL))('%s is within ₹0–₹2,500', (_state, amount) => {
    expect(amount).toBeGreaterThanOrEqual(0)
    expect(amount).toBeLessThanOrEqual(PROFESSIONAL_TAX_CEILING)
  })

  it('unverified levy states are 0 so we do not invent a schedule', () => {
    for (const state of PT_AMOUNT_UNVERIFIED) {
      expect(PROFESSIONAL_TAX_ANNUAL[state]).toBe(0)
    }
  })

  it('Karnataka is ₹2,500/year (200×11 + 300 Feb) under Karnataka Act No. 33 of 2025', () => {
    expect(PROFESSIONAL_TAX_ANNUAL.KA).toBe(2_500)
    expect(PT_AMOUNT_UNVERIFIED).not.toContain('KA')
  })

  // Hand-derived from the primary schedules cited in professionalTax.ts (checked 2026-10-24).
  it('Tamil Nadu is Chennai’s top slab: ₹1,250 per half-year × 2 = ₹2,500 (not the pre-2018 ₹2,190)', () => {
    expect(PROFESSIONAL_TAX_ANNUAL.TN).toBe(1_250 * 2)
  })

  // Checked 2026-11-28 against the primary texts cited in professionalTax.ts.
  it('Odisha has no professional tax from 1 April 2026 (Ordinance 02 of 2026)', () => {
    expect(PROFESSIONAL_TAX_ANNUAL.OD).toBe(0)
    expect(PT_AMOUNT_UNVERIFIED).not.toContain('OD')
  })

  it('Bihar top slab (income above ₹10 lakh) is ₹2,500 and is no longer unverified', () => {
    expect(PROFESSIONAL_TAX_ANNUAL.BR).toBe(2_500)
    expect(PT_AMOUNT_UNVERIFIED).not.toContain('BR')
  })
})
