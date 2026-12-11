import { addDays, daysBetween, isIsoDate } from './dates'

/**
 * Week arithmetic for the "This week" screen. Pure: every day comes in as an
 * ISO `YYYY-MM-DD` string the UI already resolved in the user's local time
 * (`src/lib/today.ts`), so nothing here reads the clock or a time zone.
 *
 * A week starts on Monday. Working on calendar dates rather than instants is
 * what makes daylight saving irrelevant: India has none, and a user abroad who
 * has it still gets their own local Monday from `todayIso()`.
 */

/** 0 for Monday through 6 for Sunday. Throws on a string that is not a real date. */
export function weekdayOf(iso: string): number {
  if (!isIsoDate(iso)) throw new Error(`week: expected YYYY-MM-DD, got ${JSON.stringify(iso)}`)
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number]
  // getUTCDay: 0 is Sunday. Shift so Monday is 0.
  return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7
}

/** The Monday on or before `iso`: the first day of the week `iso` falls in. */
export function weekStart(iso: string): string {
  return addDays(iso, -weekdayOf(iso))
}

/** True when `a` and `b` fall in the same Monday-to-Sunday week. */
export function sameWeek(a: string, b: string): boolean {
  return weekStart(a) === weekStart(b)
}

/**
 * Which week of the search `today` is, counting the week of `firstDay` as week
 * 1. A clock set back to before the first week still reads week 1 rather than
 * zero or a negative week.
 */
export function weekNumber(firstDay: string, today: string): number {
  const weeks = Math.floor(daysBetween(weekStart(firstDay), weekStart(today)) / 7)
  return Math.max(1, weeks + 1)
}

/** The next Monday after `iso`'s week begins again: the day this week's ticks clear. */
export function nextWeekStart(iso: string): string {
  return addDays(weekStart(iso), 7)
}

/**
 * The first Monday on or after `iso`. A weekly reminder downloaded on a
 * Wednesday starts next Monday, not two days in the past; downloaded on a
 * Monday, it starts that day.
 */
export function mondayOnOrAfter(iso: string): string {
  const wd = weekdayOf(iso)
  return wd === 0 ? iso : addDays(iso, 7 - wd)
}
