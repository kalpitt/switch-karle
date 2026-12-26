import { addDays, isIsoDate } from '../engine/dates'
import { weekStart } from '../engine/week'
import type { Application, Stage } from './types'

/**
 * Follow-up dates on tracker cards (Kalpit, 2026-12-18; `ROADMAP.md`, the five
 * next steps). A card in Applied or Interviewing can carry one day to chase the
 * company. Nothing is set until the user taps (`PRODUCT.md` rule 1), and the
 * date lives on the card in `switchkarle.tracker.v1`, on the device only.
 *
 * Pure: every day comes in as a local ISO date (`src/lib/today.ts`).
 */

/** The stages where a follow-up is offered and listed. */
export const FOLLOW_UP_STAGES: readonly Stage[] = ['applied', 'interviewing']

/** The one-tap choice: a week after today (`docs/rivals/tracker.md`). */
export const FOLLOW_UP_DAYS = 7

export function offersFollowUp(app: Application): boolean {
  return app.closed == null && FOLLOW_UP_STAGES.includes(app.stage)
}

/** The day "In 7 days" sets. */
export function followUpIn(today: string, days = FOLLOW_UP_DAYS): string {
  return addDays(today, days)
}

/** A stored card with a follow-up that is not a real date keeps the card and loses the date. */
export function withValidFollowUp(app: Application): Application {
  if (app.followUpOn === undefined || isIsoDate(app.followUpOn)) return app
  const { followUpOn: _dropped, ...rest } = app
  return rest
}

export interface DueFollowUp {
  id: string
  company: string
  due: string
  /** True when the day has passed; today is due, not overdue. */
  overdue: boolean
}

/**
 * The follow-ups for the This week screen: every open card in Applied or
 * Interviewing whose day falls on or before this week's Sunday. Overdue ones
 * come first, earliest first, so the one waiting longest leads.
 */
export function dueFollowUps(list: readonly Application[], today: string): DueFollowUp[] {
  const sunday = addDays(weekStart(today), 6)
  return list
    .filter((a) => offersFollowUp(a) && a.followUpOn != null && isIsoDate(a.followUpOn) && a.followUpOn <= sunday)
    .map((a) => ({ id: a.id, company: a.company, due: a.followUpOn as string, overdue: (a.followUpOn as string) < today }))
    .sort((x, y) => (x.due === y.due ? x.company.localeCompare(y.company) : x.due < y.due ? -1 : 1))
}
