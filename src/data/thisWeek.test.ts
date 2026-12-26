import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { THIS_WEEK_STORAGE_KEY, loadThisWeek, saveThisWeek, startRecord, withTick } from './thisWeek'
import { eraseAll } from '../lib/erase'
import { resetBootEchoForTests } from '../lib/storage'

class MemoryStorage {
  private readonly data = new Map<string, string>()
  get length() {
    return this.data.size
  }
  getItem(key: string) {
    return this.data.get(key) ?? null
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

let mem = new MemoryStorage()
beforeEach(() => {
  mem = new MemoryStorage()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: mem })
  resetBootEchoForTests()
})
afterEach(() => {
  Reflect.deleteProperty(globalThis, 'localStorage')
})

// Friday 11 Dec 2026 is in the week of Monday 7 Dec.
const FRI = '2026-12-11'

describe('storage: nothing until Start, then one key', () => {
  it('the Start tap after a load that found nothing is saved, not swallowed as a boot echo', () => {
    expect(loadThisWeek()).toBeNull()
    expect(saveThisWeek(startRecord(FRI))).toBe(true)
    expect(JSON.parse(mem.getItem(THIS_WEEK_STORAGE_KEY)!)).toEqual({ startedOn: FRI, week: '2026-12-07', ticks: {} })
    expect(loadThisWeek()).toEqual(startRecord(FRI))
  })

  it('the erase control removes it', () => {
    loadThisWeek()
    saveThisWeek(withTick(startRecord(FRI), 'apply', true, FRI))
    expect(eraseAll().removed).toContain(THIS_WEEK_STORAGE_KEY)
    expect(mem.getItem(THIS_WEEK_STORAGE_KEY)).toBeNull()
  })
})
