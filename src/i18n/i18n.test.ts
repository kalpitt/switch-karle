import { describe, expect, it } from 'vitest'
import { dictionaries } from './index'
import { HINDI_PENDING } from './hi-pending'

describe('dictionary integrity', () => {
  it('every English key has a non-blank Hindi pair (full EN→HI parity), except those waiting for the Hindi pass', () => {
    const missing = Object.keys(dictionaries.en).filter(
      (key) => !HINDI_PENDING.includes(key) && (!(key in dictionaries.hi) || dictionaries.hi[key].trim() === ''),
    )
    expect(missing).toEqual([])
  })

  it('Hindi strings do not invent {placeholders} that English does not have', () => {
    const names = (s: string) => new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))
    const invented = Object.keys(dictionaries.en).filter((key) => {
      const enNames = names(dictionaries.en[key])
      const hiNames = names(dictionaries.hi[key] ?? '')
      return [...hiNames].some((name) => !enNames.has(name))
    })
    expect(invented).toEqual([])
  })

  it('every key in hi also exists in en (no orphaned Hindi-only UI keys outside flag.*)', () => {
    const orphaned = Object.keys(dictionaries.hi).filter(
      (key) => !key.startsWith('flag.') && !(key in dictionaries.en),
    )
    expect(orphaned).toEqual([])
  })
})
