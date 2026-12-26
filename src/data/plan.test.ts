import { afterEach, describe, expect, it } from 'vitest'
import { resetBootEchoForTests } from '../lib/storage'
import { PLAN_STORAGE_KEY, erasePlan, loadPlan, savePlan } from './plan'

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

describe('the saved plan', () => {
  /**
   * The failure docs/DIRECTION.md Part 13 sends you to ARCHITECTURE for. The
   * boot read arms a skip meant to stop a tool persisting its own defaults, and
   * this record has no mount echo to spend it on. Without `releaseBootEcho` the
   * skip is still armed when the first real save arrives — and for a first-time
   * visitor that save is their resign date, the whole point of the session.
   */
  it('persists the first decision of the session — the boot-echo skip must not eat it', () => {
    install()
    loadPlan() // the page booting: reads, finds nothing
    savePlan({ resignDate: '2027-06-01' }) // the user taps "keep the hike"
    expect(mem.getItem(PLAN_STORAGE_KEY)).not.toBeNull()
    expect(loadPlan()).toEqual({ resignDate: '2027-06-01' })
  })

  it('never stores money, whatever the caller passes', () => {
    install()
    mem.setItem(
      PLAN_STORAGE_KEY,
      JSON.stringify({ resignDate: '2027-06-01', monthlyBasicDA: 72_000, noticePeriodDays: 90 }),
    )
    expect(loadPlan()).toEqual({ resignDate: '2027-06-01' })
  })

  it('merges rather than replaces: one answer never wipes the last one', () => {
    install()
    savePlan({ hikeCreditMonth: 5, hikeCreditYear: 2027 })
    savePlan({ resignDate: '2027-06-01' })
    expect(loadPlan()).toEqual({
      hikeCreditMonth: 5,
      hikeCreditYear: 2027,
      resignDate: '2027-06-01',
    })
  })

  it('survives a corrupt or non-object record without throwing', () => {
    install()
    mem.setItem(PLAN_STORAGE_KEY, 'not json at all')
    expect(loadPlan()).toEqual({})
    mem.setItem(PLAN_STORAGE_KEY, JSON.stringify(['a', 'list']))
    expect(loadPlan()).toEqual({})
    mem.setItem(PLAN_STORAGE_KEY, JSON.stringify(null))
    expect(loadPlan()).toEqual({})
  })

  it('erasePlan forgets the plan and only the plan', () => {
    install()
    mem.setItem('switchkarle.current-job.v1', JSON.stringify({ monthlyBasic: 90_000 }))
    savePlan({ resignDate: '2027-06-01' })
    erasePlan()
    expect(mem.getItem(PLAN_STORAGE_KEY)).toBeNull()
    expect(mem.getItem('switchkarle.current-job.v1')).not.toBeNull()
  })
})
