import { beforeEach, describe, expect, it } from 'vitest'
import { exportEverything } from '../../lib/backup'
import { eraseAll } from '../../lib/erase'
import { resetBootEchoForTests } from '../../lib/storage'
import { addPerson, EMPTY_DRAFT, loadDraft, removePerson, saveDraft, STORAGE_KEY, updatePerson } from './store'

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
  it('uses a versioned switchkarle key', () => {
    expect(STORAGE_KEY).toBe('switchkarle.referral.v1')
  })

  it('opening the tool writes nothing: the boot echo of an empty read is skipped', () => {
    const draft = loadDraft()
    expect(draft).toEqual(EMPTY_DRAFT)
    expect(saveDraft(draft)).toBe(false)
    expect(mem.getItem(STORAGE_KEY)).toBeNull()
  })

  it('the first real edit is saved, and a reload reads it back', () => {
    saveDraft(loadDraft()) // the mount echo
    const edited = addPerson({ ...EMPTY_DRAFT, company: 'Acme' }, PRIYA, 'p1')
    expect(saveDraft(edited)).toBe(true)
    resetBootEchoForTests() // a new page load
    const back = loadDraft()
    expect(back.company).toBe('Acme')
    expect(back.people).toEqual([{ ...PRIYA, id: 'p1' }])
  })

  it('erase clears the key, and the backup file carries it before that', () => {
    saveDraft(loadDraft())
    saveDraft(addPerson({ ...EMPTY_DRAFT, company: 'Acme' }, PRIYA, 'p1'))
    expect(JSON.parse(exportEverything()).keys[STORAGE_KEY]).toContain('Priya')
    const result = eraseAll()
    expect(result.removed).toContain(STORAGE_KEY)
    expect(result.failed).toEqual([])
    expect(mem.getItem(STORAGE_KEY)).toBeNull()
  })

  it('a damaged saved file does not break the tool: bad rows are dropped, bad values defaulted', () => {
    mem.setItem(
      STORAGE_KEY,
      JSON.stringify({
        company: 7,
        people: [{ id: 'a', name: 'Asha', tie: 'boss', status: 'maybe' }, { id: 'b', name: '  ' }, 'junk', null],
      }),
    )
    const draft = loadDraft()
    expect(draft.company).toBe('')
    expect(draft.people).toEqual([{ id: 'a', name: 'Asha', tie: 'stranger', status: 'not-asked', note: '' }])
  })
})

describe('list edits', () => {
  it('adds a trimmed person, ignores a blank name, updates status and removes', () => {
    let d = addPerson(EMPTY_DRAFT, { ...PRIYA, name: '  Priya ', note: ' x ' }, 'p1')
    expect(d.people).toEqual([{ ...PRIYA, name: 'Priya', note: 'x', id: 'p1' }])
    expect(addPerson(d, { ...PRIYA, name: '   ' }, 'p2')).toBe(d)
    d = updatePerson(d, 'p1', { status: 'referred' })
    expect(d.people[0]!.status).toBe('referred')
    expect(removePerson(d, 'p1').people).toEqual([])
  })
})
