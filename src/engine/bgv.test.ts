import { describe, expect, it } from 'vitest'
import { bgvPrep } from './bgv'

describe('bgvPrep', () => {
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
})
