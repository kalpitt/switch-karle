import { isIsoDate } from '../engine/dates'
import { weekNumber, weekStart } from '../engine/week'
import { readJson, releaseBootEcho, writeJson } from '../lib/storage'

/**
 * The "This week" record: the weekly routine for someone applying (Kalpit,
 * 2026-12-11: stay the guide, no job listings, a screen to come back to each
 * week).
 *
 * Nothing is written until the user taps Start (PRODUCT.md rule 6). The record
 * holds three things and no more: the day they started, which week the ticks
 * belong to, and the ticks. No company, no role, no number. A new week drops
 * the old ticks rather than keeping a history nobody asked to keep.
 */
export const THIS_WEEK_STORAGE_KEY = 'switchkarle.this-week.v1' as const

/** The page's slug, `/this-week/` and `/hi/this-week/`. */
export const THIS_WEEK = 'this-week' as const

/** The weekly actions, in the order they show. Ids are stored, so never rename one. */
export const WEEKLY_ACTION_IDS = ['apply', 'follow-up', 'referral', 'profile', 'interview'] as const
export type WeeklyActionId = (typeof WEEKLY_ACTION_IDS)[number]

export interface WeeklyAction {
  id: WeeklyActionId
  /** Rough time, 15 or less (PRODUCT.md rule 10). */
  minutes: number
  /** A registry slug to open, or none when the action happens off the site. */
  tool?: string
}

/**
 * Where an action has a tool on this site, it links to it. Three better
 * targets are being built (`referral-finder`, `interview-prep`,
 * `where-to-find-openings`); `thisWeek.test.ts` fails on a slug that is not in
 * the registry, so each joins here once it exists.
 */
export const WEEKLY_ACTIONS: readonly WeeklyAction[] = [
  { id: 'apply', minutes: 15, tool: 'tracker' },
  { id: 'follow-up', minutes: 10, tool: 'recruiter-followup' },
  { id: 'referral', minutes: 10 },
  { id: 'profile', minutes: 10, tool: 'fix-my-profile' },
  { id: 'interview', minutes: 15, tool: 'expected-ctc' },
]

/** How many Mondays the calendar file repeats for: about three months of looking. */
export const REMINDER_WEEKS = 12

export interface ThisWeek {
  /** The day they tapped Start, ISO. Week 1 is the Monday-to-Sunday week it falls in. */
  startedOn: string
  /** The Monday of the week `ticks` belong to. */
  week: string
  /** Action id to the ISO day it was ticked. An unticked action is absent. */
  ticks: Partial<Record<WeeklyActionId, string>>
}

/** Keep only known fields with valid values; anything else reads as no record. */
export function sanitiseThisWeek(raw: unknown): ThisWeek | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const o = raw as Record<string, unknown>
  if (!isIsoDate(o.startedOn)) return null
  const week = isIsoDate(o.week) ? weekStart(o.week) : weekStart(o.startedOn)
  const ticks: ThisWeek['ticks'] = {}
  if (typeof o.ticks === 'object' && o.ticks !== null && !Array.isArray(o.ticks)) {
    for (const id of WEEKLY_ACTION_IDS) {
      const day = (o.ticks as Record<string, unknown>)[id]
      if (isIsoDate(day)) ticks[id] = day
    }
  }
  return { startedOn: o.startedOn, week, ticks }
}

/** The record as Start writes it: week 1, nothing ticked. */
export function startRecord(today: string): ThisWeek {
  return { startedOn: today, week: weekStart(today), ticks: {} }
}

/** This week's ticks: last week's never show, and the next tick replaces them. */
export function ticksFor(record: ThisWeek, today: string): ThisWeek['ticks'] {
  return record.week === weekStart(today) ? record.ticks : {}
}

/** Tick or untick one action today. Ticks from an earlier week are dropped first. */
export function withTick(record: ThisWeek, id: WeeklyActionId, ticked: boolean, today: string): ThisWeek {
  const ticks = { ...ticksFor(record, today) }
  if (ticked) ticks[id] = today
  else delete ticks[id]
  return { startedOn: record.startedOn, week: weekStart(today), ticks }
}

export interface WeekView {
  /** Week 1 is the week they started. */
  weekNo: number
  ticks: ThisWeek['ticks']
  done: number
}

export function weekView(record: ThisWeek, today: string): WeekView {
  const ticks = ticksFor(record, today)
  return {
    weekNo: weekNumber(record.startedOn, today),
    ticks,
    done: WEEKLY_ACTION_IDS.filter((id) => ticks[id] != null).length,
  }
}

export function loadThisWeek(): ThisWeek | null {
  const record = sanitiseThisWeek(readJson<unknown>(THIS_WEEK_STORAGE_KEY, null))
  // Written only from taps (Start, a tick), never echoed on mount, so the
  // boot-echo skip in storage.ts must not swallow the Start tap. Same reason
  // as `loadPlan` (docs/ARCHITECTURE.md, "Nothing is written until the user types").
  releaseBootEcho(THIS_WEEK_STORAGE_KEY)
  return record
}

/** False when the browser refused the write (private mode, storage full). */
export function saveThisWeek(record: ThisWeek): boolean {
  return writeJson(THIS_WEEK_STORAGE_KEY, record)
}
