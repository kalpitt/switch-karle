import { describe, expect, it } from 'vitest'
import { bgvPrep, bgvSteps, type BgvPrepInput } from './bgv'

describe('bgvPrep', () => {
  it('a clean product-company switch is info-only', () => {
    const r = bgvPrep({ gapMonths: 0, dualPf: false, relievingPending: false, companyType: 'product' })
    expect(r.highRisk).toBe(false)
    expect(r.items.map((i) => i.id)).toEqual(['core-docs', 'type-product'])
  })

  it('6-month gap and dual PF are red; pending relieving is amber', () => {
    const r = bgvPrep({ gapMonths: 8, dualPf: true, relievingPending: true, companyType: 'gcc' })
    expect(r.highRisk).toBe(true)
    expect(r.items).toEqual([
      { id: 'core-docs', severity: 'info' },
      { id: 'employment-gap', severity: 'red' },
      { id: 'dual-pf', severity: 'red' },
      { id: 'relieving-pending', severity: 'amber' },
      { id: 'type-gcc', severity: 'info' },
    ])
  })

  it('a 3-month gap is amber, not red', () => {
    const r = bgvPrep({ gapMonths: 3, dualPf: false, relievingPending: false, companyType: 'startup' })
    expect(r.items.find((i) => i.id === 'employment-gap')?.severity).toBe('amber')
    expect(r.highRisk).toBe(false)
  })
})

/**
 * "Before you join" (round 5): at most three steps, red first, then amber, in
 * engine order inside each, then the core documents if there is room. The
 * company-type tip is a separate line, never a step.
 */
describe('bgvSteps', () => {
  const base: BgvPrepInput = { gapMonths: 0, dualPf: false, relievingPending: false, companyType: 'product' }
  const steps = (patch: Partial<BgvPrepInput>, max?: number) => bgvSteps(bgvPrep({ ...base, ...patch }).items, max)

  it('nothing flagged: the one step is the core documents', () => {
    expect(steps({})).toEqual(['core-docs'])
  })

  it('a pending relieving letter comes before the core documents', () => {
    expect(steps({ relievingPending: true })).toEqual(['relieving-pending', 'core-docs'])
  })

  it('three flagged items fill the list; the core documents drop off it', () => {
    expect(steps({ gapMonths: 7, dualPf: true, relievingPending: true })).toEqual([
      'employment-gap',
      'dual-pf',
      'relieving-pending',
    ])
  })

  it('red goes before amber even when the engine lists the amber item first', () => {
    // A 4-month gap is amber; dual PF is red.
    expect(steps({ gapMonths: 4, dualPf: true })).toEqual(['dual-pf', 'employment-gap', 'core-docs'])
  })

  it('never lists a company-type tip, whatever the type', () => {
    for (const companyType of ['product', 'services', 'gcc', 'startup'] as const) {
      expect(steps({ companyType }).some((id) => id.startsWith('type-'))).toBe(false)
    }
  })

  it('respects a smaller max', () => {
    expect(steps({ gapMonths: 7, dualPf: true, relievingPending: true }, 1)).toEqual(['employment-gap'])
    expect(steps({ relievingPending: true }, 1)).toEqual(['relieving-pending'])
  })
})
