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
})
