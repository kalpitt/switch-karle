import { afterEach, describe, expect, it } from 'vitest'
import { resetBootEchoForTests } from '../lib/storage'
import { CURRENT_JOB_STORAGE_KEY, loadCurrentJob, rememberCurrentJob } from './currentJob'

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
  // Every test is a fresh page load, not a continuation of the last one.
  resetBootEchoForTests()
}

afterEach(() => mem.clear())

describe('current job record', () => {
  it('persists the very first value typed — the boot-echo skip must not eat it', () => {
    // The trap the design entry warns about: this record never echoes on
    // mount, so the skip armed by the boot read has to be released, or the
    // user's first-ever entry is silently dropped and only the second sticks.
    install()
    loadCurrentJob() // a tool booting: reads, finds nothing
    rememberCurrentJob({ monthlyBasic: 90_000 }) // the user's first keystroke
    expect(mem.getItem(CURRENT_JOB_STORAGE_KEY)).not.toBeNull()
    expect(loadCurrentJob()).toEqual({ monthlyBasic: 90_000 })
  })

  it('ignores corrupt storage and unknown fields', () => {
    install()
    mem.setItem(CURRENT_JOB_STORAGE_KEY, '{not json')
    expect(loadCurrentJob()).toEqual({})
    mem.setItem(CURRENT_JOB_STORAGE_KEY, '"a string"')
    expect(loadCurrentJob()).toEqual({})
    mem.setItem(
      CURRENT_JOB_STORAGE_KEY,
      JSON.stringify({ monthlyBasic: '90000', monthlyGross: 1_50_000, ctcAnnual: 30_00_000 }),
    )
    expect(loadCurrentJob()).toEqual({ monthlyGross: 1_50_000 })
  })

  it('lives under the switchkarle prefix so the erase control sweeps it', () => {
    expect(CURRENT_JOB_STORAGE_KEY.startsWith('switchkarle.')).toBe(true)
  })
})

/**
 * The three fields the plan adds (docs/DIRECTION.md Part 5). All three are
 * facts about the employer, so they live here rather than on the plan.
 *
 * `sanitise` used to keep a field only when it was a finite number above zero,
 * which silently dropped every one of them: a join date is a string, and
 * `coveredByAct: false` — the answer that actually changes the screen — is a
 * boolean that is also falsy. Per-field validation is what these pin.
 */
describe('the employer facts the plan needs: join date, work week, Act coverage', () => {
  it('coveredByAct: false survives — it is the answer that matters', () => {
    install()
    rememberCurrentJob({ coveredByAct: false })
    expect(loadCurrentJob()).toEqual({ coveredByAct: false })
    rememberCurrentJob({ coveredByAct: true })
    expect(loadCurrentJob().coveredByAct).toBe(true)
  })
})
