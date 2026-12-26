import { afterEach, describe, expect, it } from 'vitest'
import { seedFromPlan } from './planDates'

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

afterEach(() => mem.clear())
const MAP = { joinDate: 'joinDate', lastWorkingDay: 'exitDate' } as const

describe('seedFromPlan', () => {
  const dates = { joinDate: '2022-01-12', resignDate: '2027-06-01', lastWorkingDay: '2027-08-29' }

  it('never touches a draft the person saved in the tool', () => {
    const saved = { basic: 90_000, joinDate: '2020-03-01', exitDate: '2026-12-31' }
    const { draft, seeded } = seedFromPlan(saved, dates, MAP, true)
    expect(draft).toBe(saved)
    expect(seeded).toEqual({})
  })
})
