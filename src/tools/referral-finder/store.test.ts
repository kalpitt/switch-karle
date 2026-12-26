import { beforeEach, describe, expect, it } from 'vitest'
import { resetBootEchoForTests } from '../../lib/storage'
import { addPerson, EMPTY_DRAFT, loadDraft, saveDraft } from './store'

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

let mem: MemoryStorage

beforeEach(() => {
  mem = new MemoryStorage()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: mem })
  resetBootEchoForTests()
})

const PRIYA = { name: 'Priya', tie: 'colleague' as const, status: 'not-asked' as const, note: 'met at Globex' }

describe('referral finder storage', () => {
  it('the first real edit is saved, and a reload reads it back', () => {
    saveDraft(loadDraft()) // the mount echo
    const edited = addPerson({ ...EMPTY_DRAFT, company: 'Acme' }, PRIYA, 'p1')
    expect(saveDraft(edited)).toBe(true)
    resetBootEchoForTests() // a new page load
    const back = loadDraft()
    expect(back.company).toBe('Acme')
    expect(back.people).toEqual([{ ...PRIYA, id: 'p1' }])
  })
})
