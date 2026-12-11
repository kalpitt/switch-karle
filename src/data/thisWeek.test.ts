import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  THIS_WEEK_STORAGE_KEY,
  WEEKLY_ACTIONS,
  WEEKLY_ACTION_IDS,
  loadThisWeek,
  sanitiseThisWeek,
  saveThisWeek,
  startRecord,
  ticksFor,
  weekView,
  withTick,
} from './thisWeek'
import { OPEN_PAGE, TOOLS } from './tools'
import { dictionaries } from '../i18n'
import { eraseAll } from '../lib/erase'
import { collectSaved, parseEverything, restoreEverything, exportEverything } from '../lib/backup'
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
const SUN = '2026-12-13'
const NEXT_MON = '2026-12-14'

describe('the weekly actions', () => {
  it('are three to five, each fifteen minutes or less (PRODUCT.md rules 9 and 10)', () => {
    expect(WEEKLY_ACTIONS.length).toBeGreaterThanOrEqual(3)
    expect(WEEKLY_ACTIONS.length).toBeLessThanOrEqual(5)
    expect(WEEKLY_ACTIONS.map((a) => a.id)).toEqual([...WEEKLY_ACTION_IDS])
    for (const a of WEEKLY_ACTIONS) expect(a.minutes).toBeLessThanOrEqual(15)
  })

  it('link only to tools that exist in the registry', () => {
    const slugs = new Set(TOOLS.map((t) => t.slug))
    for (const a of WEEKLY_ACTIONS) if (a.tool) expect(slugs.has(a.tool), a.tool).toBe(true)
  })

  it('every action has its title, line and, where it links, a link label in both languages', () => {
    for (const a of WEEKLY_ACTIONS) {
      const keys = [`this-week.action.${a.id}.title`, `this-week.action.${a.id}.body`]
      if (a.tool) keys.push(`this-week.action.${a.id}.open`)
      for (const key of keys) {
        expect(dictionaries.en[key]?.trim(), key).toBeTruthy()
        expect(dictionaries.hi[key]?.trim(), key).toBeTruthy()
      }
    }
  })
})

describe('ticks reset each new week', () => {
  it('Start is week 1 with nothing ticked', () => {
    expect(weekView(startRecord(FRI), FRI)).toEqual({ weekNo: 1, ticks: {}, done: 0 })
  })

  it('a tick shows for the rest of the week, Sunday included', () => {
    const r = withTick(startRecord(FRI), 'apply', true, FRI)
    expect(weekView(r, SUN)).toEqual({ weekNo: 1, ticks: { apply: FRI }, done: 1 })
  })

  it('on Monday last week’s ticks are gone and the week count moves on', () => {
    const r = withTick(withTick(startRecord(FRI), 'apply', true, FRI), 'profile', true, SUN)
    expect(weekView(r, NEXT_MON)).toEqual({ weekNo: 2, ticks: {}, done: 0 })
  })

  it('the first tick of a new week drops last week’s and keeps the start day', () => {
    const last = withTick(startRecord(FRI), 'apply', true, FRI)
    const now = withTick(last, 'referral', true, NEXT_MON)
    expect(now).toEqual({ startedOn: FRI, week: NEXT_MON, ticks: { referral: NEXT_MON } })
  })

  it('unticking removes only that action', () => {
    const r = withTick(withTick(startRecord(FRI), 'apply', true, FRI), 'follow-up', true, FRI)
    expect(withTick(r, 'apply', false, FRI).ticks).toEqual({ 'follow-up': FRI })
  })

  it('resets across the year end: ticked 31 Dec, gone on Monday 4 Jan, week 5', () => {
    const r = withTick(startRecord(FRI), 'interview', true, '2026-12-31')
    expect(ticksFor(r, '2027-01-03')).toEqual({ interview: '2026-12-31' })
    expect(weekView(r, '2027-01-04')).toEqual({ weekNo: 5, ticks: {}, done: 0 })
  })
})

describe('sanitiseThisWeek', () => {
  it('reads nothing that has no valid start day', () => {
    for (const bad of [null, 'x', [], {}, { startedOn: '2026-02-30' }]) expect(sanitiseThisWeek(bad)).toBeNull()
  })

  it('drops unknown actions and bad days, and snaps the week to its Monday', () => {
    expect(
      sanitiseThisWeek({ startedOn: FRI, week: FRI, ticks: { apply: FRI, nope: FRI, profile: 'soon' }, extra: 1 }),
    ).toEqual({ startedOn: FRI, week: '2026-12-07', ticks: { apply: FRI } })
  })
})

describe('storage: nothing until Start, then one key', () => {
  it('loading writes nothing', () => {
    expect(loadThisWeek()).toBeNull()
    expect(mem.length).toBe(0)
  })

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

  it('the backup file carries it and a restore puts it back byte for byte', () => {
    loadThisWeek()
    saveThisWeek(withTick(startRecord(FRI), 'apply', true, FRI))
    const raw = mem.getItem(THIS_WEEK_STORAGE_KEY)!
    expect(collectSaved()[THIS_WEEK_STORAGE_KEY]).toBe(raw)
    const file = exportEverything(new Date(Date.UTC(2026, 11, 11)))
    eraseAll()
    expect(restoreEverything(parseEverything(file), false).written).toContain(THIS_WEEK_STORAGE_KEY)
    expect(mem.getItem(THIS_WEEK_STORAGE_KEY)).toBe(raw)
  })
})

describe('the installed app opens on this screen', () => {
  const page = readFileSync(new URL('../pages/open.astro', import.meta.url), 'utf8')
  const manifest = JSON.parse(readFileSync(new URL('../../public/manifest.webmanifest', import.meta.url), 'utf8'))

  it('the manifest starts the app on the open page and keeps its identity', () => {
    expect(manifest.start_url).toBe(`./${OPEN_PAGE}/`)
    // Without an id, Chrome derives one from start_url, so moving start_url
    // would make installed copies a different app. "/" is the id they already have.
    expect(manifest.id).toBe('/')
  })

  it('the open page reads the same keys the code writes', () => {
    expect(page).toContain(`localStorage.getItem('${THIS_WEEK_STORAGE_KEY}')`)
    expect(page).toContain("localStorage.getItem('switchkarle.lang.v1')")
    expect(page).toContain("'this-week/'")
  })
})
