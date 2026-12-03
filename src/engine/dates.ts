/**
 * Calendar-only date math. ISO `YYYY-MM-DD` in, ISO `YYYY-MM-DD` out.
 * No time-of-day, no local timezone — Date.UTC so IST vs UTC cannot shift a day.
 */

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/
const MS_PER_DAY = 86_400_000

interface Ymd {
  y: number
  m: number
  d: number
}

function isLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
}

function daysInMonth(y: number, m: number): number {
  return [0, 31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m]!
}

function parts(iso: string): Ymd {
  const match = ISO.exec(iso)
  if (!match) throw new Error(`dates: expected YYYY-MM-DD, got ${JSON.stringify(iso)}`)
  const y = Number(match[1])
  const m = Number(match[2])
  const d = Number(match[3])
  if (m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) {
    throw new Error(`dates: invalid calendar date ${iso}`)
  }
  return { y, m, d }
}

function toUtcMs(p: Ymd): number {
  return Date.UTC(p.y, p.m - 1, p.d)
}

function formatISO(p: Ymd): string {
  const y = String(p.y).padStart(4, '0')
  const m = String(p.m).padStart(2, '0')
  const d = String(p.d).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * True for a real calendar date written as `YYYY-MM-DD`. The predicate the rest
 * of the app needs before it hands a string to the functions below, which throw
 * rather than guess. `2022-02-30` parses as digits and is still not a day.
 */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string') return false
  try {
    parts(value)
    return true
  } catch {
    return false
  }
}

/**
 * Where a date sits in its month: its day of the month and how many calendar
 * days that month has. 12 December 2026 is day 12 of 31.
 */
export function dayOfMonth(iso: string): { day: number; daysInMonth: number } {
  const p = parts(iso)
  return { day: p.d, daysInMonth: daysInMonth(p.y, p.m) }
}

/** Signed whole days from `from` to `to`, not including the start day. */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtcMs(parts(to)) - toUtcMs(parts(from))) / MS_PER_DAY)
}

/** Add `months` (may be negative). Excess days clamp to the target month's last day. */
export function addMonths(iso: string, months: number): string {
  if (!Number.isInteger(months) || !Number.isFinite(months)) {
    throw new Error(`dates: months must be a finite integer, got ${String(months)}`)
  }
  const p = parts(iso)
  const total = p.y * 12 + (p.m - 1) + months
  const y = Math.floor(total / 12)
  let monthIndex = total % 12
  if (monthIndex < 0) monthIndex += 12
  const m = monthIndex + 1
  const d = Math.min(p.d, daysInMonth(y, m))
  return formatISO({ y, m, d })
}

/** Add whole days (may be negative). UTC calendar, same rules as `daysBetween`. */
export function addDays(iso: string, days: number): string {
  if (!Number.isInteger(days) || !Number.isFinite(days)) {
    throw new Error(`dates: days must be a finite integer, got ${String(days)}`)
  }
  const ms = toUtcMs(parts(iso)) + days * MS_PER_DAY
  const d = new Date(ms)
  return formatISO({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() })
}

/**
 * Elapsed months from `from` to `to` as a fraction, so a window that ends
 * eleven and a half months in is not rounded up into a twelfth month. Whole
 * months count by calendar anniversary — 15 Jan to 15 Feb is exactly 1 — and
 * the tail is the leftover days over the length of the month they fall in.
 * Negative when `to` is before `from`.
 */
export function monthsBetween(from: string, to: string): number {
  const f = parts(from)
  const t = parts(to)
  if (toUtcMs(t) < toUtcMs(f)) return -monthsBetween(to, from)
  let whole = (t.y - f.y) * 12 + (t.m - f.m)
  if (t.d < f.d) whole -= 1
  const anchor = addMonths(from, whole)
  const span = daysBetween(anchor, addMonths(from, whole + 1))
  const tail = daysBetween(anchor, to)
  return span > 0 ? whole + tail / span : whole
}

/**
 * Last working day if the full notice is served.
 * Convention: LWD = resignation date + notice days (calendar), the courts' default. The letter can
 * count differently: one that counts the resignation day itself ends a day earlier.
 * 2026-11-28: changed from + notice − 1 to the courts' default after the CA review.
 * 2026-10-24: no statute governs. General Clauses Act, 1897 s.9 (the word "from" excludes the
 * first day) binds only Central Acts and Regulations, not contracts. But the Supreme Court in
 * Haru Das Gupta v. State of West Bengal, AIR 1972 SC 1293, called it "well established that where
 * a particular time is given from a certain date within which an act is to be done, the day on
 * that date is to be excluded". On that reading notice "from" the resignation date ends on
 * resignation date + notice days, which is what this function returns. Which reading applies
 * is the letter's wording.
 */
export function lastWorkingDay(resignDate: string, noticePeriodDays: number): string {
  const n = Number.isInteger(noticePeriodDays) && noticePeriodDays >= 1 ? noticePeriodDays : 1
  return addDays(resignDate, n)
}

/**
 * True when the new join date is on or before LWD. EPFO's member portal often
 * cannot record two employers on overlapping days — portal behaviour, not a named statute.
 */
export function epfoDateOverlap(lwd: string, newJoinDate: string): boolean {
  return daysBetween(lwd, newJoinDate) <= 0
}

/** UTC day of week for an ISO date: 0 = Sunday … 6 = Saturday. */
function utcDayOfWeek(iso: string): number {
  return new Date(toUtcMs(parts(iso))).getUTCDay()
}

/**
 * True when `iso` is a working day on the given schedule: Monday–Friday on a
 * 5-day week, Monday–Saturday on a 6-day week. Sunday is never a working day
 * on either.
 */
function isWorkingDay(iso: string, weekDays: 5 | 6): boolean {
  const dow = utcDayOfWeek(iso)
  return weekDays === 5 ? dow >= 1 && dow <= 5 : dow >= 1 && dow <= 6
}

/**
 * Count of working days from `startIso` to `endIso`, both inclusive, on the
 * given week schedule. `endIso` before `startIso` returns 0 — this counts
 * forward only, which is all the s.54(B)(a) fast path needs.
 */
export function workingDaysBetween(startIso: string, endIso: string, weekDays: 5 | 6): number {
  const start = toUtcMs(parts(startIso))
  const end = toUtcMs(parts(endIso))
  if (end < start) return 0
  let count = 0
  let iso = startIso
  let ms = start
  while (ms <= end) {
    if (isWorkingDay(iso, weekDays)) count += 1
    ms += MS_PER_DAY
    iso = addDays(iso, 1)
  }
  return count
}

/**
 * The ISO date of the `n`th working day on or after `startIso` (inclusive,
 * so `n = 1` can return `startIso` itself when it is a working day). `n` must
 * be a positive integer.
 */
export function nthWorkingDayFrom(startIso: string, n: number, weekDays: 5 | 6): string {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error(`dates: n must be a positive integer, got ${String(n)}`)
  }
  let iso = startIso
  let count = 0
  for (;;) {
    if (isWorkingDay(iso, weekDays)) {
      count += 1
      if (count === n) return iso
    }
    iso = addDays(iso, 1)
  }
}

export interface Tenure {
  completedYears: number
  /** Elapsed days since the last join-anniversary (0 on an exact anniversary). */
  daysIntoCurrentYear: number
  /** True at 5 completed years, or 4 years plus ≥`fourYearDaysThreshold` days into the fifth. */
  qualifiesFourYear240Day: boolean
}

/**
 * `fourYearDaysThreshold` is the s.2A fast-path day count into year five:
 * 240 for a 6-day week (default), 190 for a 5-day week.
 */
export function completedYearsWithDayCount(
  joinISO: string,
  exitISO: string,
  fourYearDaysThreshold = 240,
): Tenure {
  const join = parts(joinISO)
  const exit = parts(exitISO)
  let completedYears = exit.y - join.y
  if (exit.m < join.m || (exit.m === join.m && exit.d < join.d)) completedYears -= 1
  if (completedYears < 0) {
    return { completedYears: 0, daysIntoCurrentYear: 0, qualifiesFourYear240Day: false }
  }
  const lastAnniversary = addMonths(joinISO, completedYears * 12)
  const daysIntoCurrentYear = daysBetween(lastAnniversary, exitISO)
  const qualifiesFourYear240Day =
    completedYears >= 5 || (completedYears === 4 && daysIntoCurrentYear >= fourYearDaysThreshold)
  return { completedYears, daysIntoCurrentYear, qualifiesFourYear240Day }
}
