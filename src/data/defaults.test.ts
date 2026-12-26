import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_OFFER, loadOffer, offerAtCtc, saveOffer } from './defaults'
import { resetBootEchoForTests } from '../lib/storage'

class MemoryStorage {
  private readonly data = new Map<string, string>()
  get length() {
    return this.data.size
  }
  clear() {
    this.data.clear()
  }
  getItem(key: string) {
    return this.data.has(key) ? this.data.get(key)! : null
  }
  setItem(key: string, value: string) {
    this.data.set(key, value)
  }
  removeItem(key: string) {
    this.data.delete(key)
  }
  key(i: number) {
    return [...this.data.keys()][i] ?? null
  }
}

const mem = new MemoryStorage()

function install() {
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: mem })
  // Every test starts as a fresh page load, not a continuation of the last one
  // — otherwise a boot-echo mark armed (or consumed) by one test on
  // DECODER_STORAGE_KEY would leak into the next test that reuses it.
  resetBootEchoForTests()
}

afterEach(() => mem.clear())

describe('defaults and handoff', () => {
  it('preserves saved offer in loadOffer', () => {
    install()
    saveOffer({ ...DEFAULT_OFFER, ctcAnnual: 1_800_000, noticePeriodDays: 90, state: 'MH' })
    const loaded = loadOffer()
    expect(loaded.ctcAnnual).toBe(1_800_000)
    expect(loaded.noticePeriodDays).toBe(90)
    expect(loaded.state).toBe('MH')
  })
})

describe('offerAtCtc', () => {
  const saved = { ...DEFAULT_OFFER, ctcAnnual: 2_400_000, variableAnnual: 400_000, basicPercent: 45 }

  it('keeps the structure but not the bonus at any other CTC', () => {
    const counter = offerAtCtc(saved, 2_000_000)
    expect(counter.ctcAnnual).toBe(2_000_000)
    expect(counter.variableAnnual).toBe(0)
    expect(counter.basicPercent).toBe(45)
    expect(counter.esop).toBeUndefined()
    expect(counter.joiningBonus).toBeUndefined()
  })
})
