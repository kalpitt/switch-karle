import { beforeEach, describe, expect, it } from 'vitest'
import { addApplication, archiveApplication, hasUndo, load, mergeApplications, parseBackup, removeApplication, restoreAll, restoreApplication, save, splitApplications, STORAGE_KEY, undoLastRestore, updateApplication, type BackupBundle } from './store'
import type { Application } from './types'

/** Minimal localStorage shim with error injection capability for testing full quota / blocked storage. */
class LocalStorageShim {
  private store = new Map<string, string>()
  public shouldThrowOnSet = false
  public throwOnlyOnKeys = new Set<string>()

  getItem(key: string): string | null {
    return this.store.has(key) ? this.store.get(key)! : null
  }
  setItem(key: string, value: string): void {
    if (this.shouldThrowOnSet || this.throwOnlyOnKeys.has(key)) {
      throw new Error('QuotaExceededError: storage is full')
    }
    this.store.set(key, value)
  }
  removeItem(key: string): void {
    this.store.delete(key)
  }
  clear(): void {
    this.store.clear()
    this.shouldThrowOnSet = false
    this.throwOnlyOnKeys.clear()
  }
}

let mem = new LocalStorageShim()

beforeEach(() => {
  mem = new LocalStorageShim()
  Object.defineProperty(globalThis, 'localStorage', {
    value: mem,
    configurable: true,
    writable: true,
  })
})

describe('load', () => {
  it('returns [] when storage holds corrupted JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')
    expect(load()).toEqual([])
  })

  it('round-trips what save() wrote', () => {
    const list = addApplication([], { company: 'Acme', role: 'SDE II' })
    expect(save(list)).toBe(true)
    expect(load()).toEqual(list)
  })
})

describe('save', () => {
  it('returns false and does not throw when setItem throws', () => {
    mem.shouldThrowOnSet = true
    const list = addApplication([], { company: 'Acme', role: 'SDE II' })
    expect(() => save(list)).not.toThrow()
    expect(save(list)).toBe(false)
  })
})

describe('addApplication', () => {
  it('appends a new application with defaults filled in', () => {
    const list = addApplication([], { company: 'Acme', role: 'SDE II' })
    expect(list).toHaveLength(1)
    const app = list[0]
    expect(app.company).toBe('Acme')
    expect(app.role).toBe('SDE II')
    expect(app.stage).toBe('researching')
    expect(app.appliedOn).toBeUndefined()
    expect(app.id).toBeTruthy()
    expect(app.createdAt).toBeTruthy()
    expect(app.updatedAt).toBe(app.createdAt)
  })
})

describe('updateApplication', () => {
  it('updates matching fields and bumps updatedAt', () => {
    const list = addApplication([], { company: 'Acme', role: 'SDE II' })
    const orig = list[0]
    const updated = updateApplication(list, orig.id, { role: 'Staff SDE', stage: 'interviewing' })
    expect(updated[0]).toMatchObject({ id: orig.id, company: 'Acme', role: 'Staff SDE', stage: 'interviewing' })
    expect(updated[0].updatedAt >= orig.updatedAt).toBe(true)
  })

  it('leaves other applications untouched', () => {
    let list = addApplication([], { company: 'A', role: 'Dev' })
    list = addApplication(list, { company: 'B', role: 'PM' })
    const updated = updateApplication(list, list[0].id, { company: 'A Prime' })
    expect(updated[1]).toEqual(list[1])
  })
})

describe('removeApplication', () => {
  it('removes matching application by id', () => {
    let list = addApplication([], { company: 'A', role: 'Dev' })
    list = addApplication(list, { company: 'B', role: 'PM' })
    const idToRemove = list[0].id
    const updated = removeApplication(list, idToRemove)
    expect(updated).toHaveLength(1)
    expect(updated[0].company).toBe('B')
  })
})

describe('mergeApplications (pure list transform)', () => {
  const appA: Application = {
    id: 'app-a',
    company: 'Alpha Corp',
    role: 'Staff Engineer',
    stage: 'applied',
    createdAt: '2026-08-01T10:00:00.000Z',
    updatedAt: '2026-08-01T10:00:00.000Z',
  }
  const appB: Application = {
    id: 'app-b',
    company: 'Beta Inc',
    role: 'Lead PM',
    stage: 'interviewing',
    createdAt: '2026-08-02T10:00:00.000Z',
    updatedAt: '2026-08-02T10:00:00.000Z',
  }
  const appC: Application = {
    id: 'app-c',
    company: 'Gamma Labs',
    role: 'VP Product',
    stage: 'offer',
    createdAt: '2026-08-03T10:00:00.000Z',
    updatedAt: '2026-08-03T10:00:00.000Z',
  }

  it('an incoming item with a newer updatedAt replaces the current one', () => {
    const newerAppA: Application = {
      ...appA,
      stage: 'offer',
      ctcDiscussedAnnual: 4_500_000,
      updatedAt: '2026-08-10T10:00:00.000Z',
    }
    const current = [appA, appB]
    const incoming = [newerAppA]
    const merged = mergeApplications(current, incoming)
    expect(merged).toHaveLength(2)
    expect(merged[0]).toEqual(newerAppA)
    expect(merged[1]).toEqual(appB)
  })

  it('an id only in the incoming list is appended', () => {
    const current = [appA, appB]
    const incoming = [appC]
    const merged = mergeApplications(current, incoming)
    expect(merged).toHaveLength(3)
    expect(merged[0]).toEqual(appA)
    expect(merged[1]).toEqual(appB)
    expect(merged[2]).toEqual(appC)
  })

  it('an id only in the current list survives', () => {
    const current = [appA, appB, appC]
    const incoming = [appB]
    const merged = mergeApplications(current, incoming)
    expect(merged).toHaveLength(3)
    expect(merged[0]).toEqual(appA)
    expect(merged[1]).toEqual(appB)
    expect(merged[2]).toEqual(appC)
  })
})

describe('exportAll / parseBackup', () => {
  it('parseBackup throws on malformed JSON', () => {
    expect(() => parseBackup('{not valid json')).toThrow('Invalid backup file: not valid JSON.')
  })
})

describe('restoreAll / mergeBackup / undo', () => {
  const currentApp: Application = {
    id: 'orig-1',
    company: 'Current Corp',
    role: 'SDE III',
    stage: 'interviewing',
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
  }
  const backupApp1: Application = {
    id: 'orig-1',
    company: 'Current Corp',
    role: 'Staff SDE',
    stage: 'offer',
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-05T00:00:00.000Z',
  }
  const backupApp2: Application = {
    id: 'backup-2',
    company: 'New Venture',
    role: 'Founder',
    stage: 'applied',
    createdAt: '2026-08-04T00:00:00.000Z',
    updatedAt: '2026-08-04T00:00:00.000Z',
  }

  it('restoreAll writes a snapshot, and undoLastRestore returns the pre-restore board exactly', () => {
    save([currentApp])
    expect(load()).toEqual([currentApp])

    const bundle: BackupBundle = {
      version: 1,
      decoder: { ctcAnnual: 3_600_000 },
      tracker: [backupApp1, backupApp2],
    }

    const success = restoreAll(bundle)
    expect(success).toBe(true)
    expect(load()).toEqual([backupApp1, backupApp2])
    expect(hasUndo()).toBe(true)

    // Undo restore: returns pre-restore board exactly and clears snapshot
    const undone = undoLastRestore()
    expect(undone).toEqual([currentApp])
    expect(load()).toEqual([currentApp])
    expect(hasUndo()).toBe(false)
    expect(undoLastRestore()).toBeNull()
  })
})

describe('archive and restore', () => {
  it('an old v1 backup with no closed parses and loads all cards as active', () => {
    const oldV1App = {
      id: 'old-1',
      company: 'Acme',
      role: 'Dev',
      stage: 'applied',
      createdAt: '2026-08-01T00:00:00.000Z',
      updatedAt: '2026-08-01T00:00:00.000Z',
    }
    const json = JSON.stringify({ version: 1, decoder: null, tracker: [oldV1App] })
    const parsed = parseBackup(json)
    expect(parsed.tracker).toHaveLength(1)
    expect(parsed.tracker[0]?.closed).toBeUndefined()

    mem.setItem(STORAGE_KEY, JSON.stringify([oldV1App]))
    const loaded = load()
    expect(loaded).toHaveLength(1)
    expect(loaded[0]?.closed).toBeUndefined()

    const { active, archived } = splitApplications(loaded)
    expect(active.applied).toHaveLength(1)
    expect(archived).toHaveLength(0)
  })

  it('archive then restore round-trips the application exactly except updatedAt', () => {
    const app: Application = {
      id: 'app-roundtrip',
      company: 'Acme Corp',
      role: 'Senior SDE',
      stage: 'interviewing',
      ctcDiscussedAnnual: 3_000_000,
      noticePeriodDays: 30,
      source: 'referral',
      nextAction: 'Follow up',
      nextActionDate: '2026-08-01',
      appliedOn: '2026-07-20',
      notes: 'Initial interview done',
      createdAt: '2026-07-01T00:00:00.000Z',
      updatedAt: '2026-07-01T00:00:00.000Z',
    }
    const initialList = [app]
    const archivedList = archiveApplication(initialList, app.id, 'rejected', '2026-08-02')
    expect(archivedList[0]?.closed).toEqual({ reason: 'rejected', closedOn: '2026-08-02' })
    expect(archivedList[0]?.updatedAt).not.toBe(app.updatedAt)

    const restoredList = restoreApplication(archivedList, app.id)
    expect(restoredList[0]?.closed).toBeUndefined()

    const { updatedAt: origUpdated, ...origRest } = app
    const { updatedAt: restoredUpdated, ...restoredRest } = restoredList[0]!
    expect(restoredRest).toEqual(origRest)
    expect(restoredUpdated > origUpdated).toBe(true)
  })
})

