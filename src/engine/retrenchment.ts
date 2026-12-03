import { addMonths, completedYearsWithDayCount } from './dates'

/**
 * Layoff (retrenchment) money under the Industrial Relations Code, 2020.
 *
 * VERIFIED: 2026-12-03 | Source: Industrial Relations Code, 2020 (Act 35 of
 * 2020), Gazette text at
 * https://www.labour.gov.in/static/uploads/2025/07/682a44b5426bff2c1f4943ee1b2fd566.pdf
 * - s.70: no worker "in continuous service for not less than one year" is
 *   retrenched until (a) "one month's notice in writing ... or ... paid in lieu
 *   of such notice, wages for the period of the notice" and (b) compensation
 *   "equivalent to fifteen days' average pay, or average pay of such days as may
 *   be notified ... for every completed year of continuous service or any part
 *   thereof in excess of six months".
 * - s.2(d): average pay is the average of wages over the three complete
 *   calendar months before it becomes payable (monthly paid worker).
 * - s.2(zq): wages are basic pay, DA and retaining allowance, plus whatever
 *   the excluded parts (HRA, conveyance and the rest of (a) to (i)) exceed
 *   one-half of all remuneration by. As in `gratuity.ts`, this engine is given
 *   basic + DA only, so every rupee figure here is a FLOOR.
 * - s.2(zr): only a "worker" is covered. Excluded: anyone employed mainly in a
 *   managerial or administrative capacity, and anyone in a supervisory
 *   capacity drawing wages over ₹18,000 a month (no higher amount notified:
 *   MoLE FAQ compilation as on 25.10.2026, Q154 and Q189,
 *   https://www.labour.gov.in/static/uploads/2026/11/da640b1558a315e81e22ce5ac12f463f.pdf).
 * - s.79: the three months' notice for 300+ workers applies only to a
 *   factory, mine or plantation (s.77(3)), so it is not modelled.
 * - In force from 21 November 2025 (MoLE FAQ compilation, Q on s.28(1):
 *   "the Code has been made effective from 21st November 2025").
 * Not modelled: the 240-days-in-12-months deeming of one year (s.66
 * Explanation 1), so someone just under a calendar year is told to check it;
 * the worker re-skilling fund's 15 days' wages (s.83), which the Government
 * pays from a fund, not the employer to the worker.
 */
export const RETRENCHMENT_DAYS_PER_YEAR = 15
export const RETRENCHMENT_NOTICE_MONTHS = 1
/** s.2(zr)(iv): a supervisor paid more than this a month is not a "worker". */
export const SUPERVISOR_WAGE_LIMIT = 18_000

// CONVENTION: one day's average pay = monthly wages ÷ 30. The Code does not
// say how a monthly wage becomes a day's pay for s.70(b) (gratuity's 15/26
// is written into s.53(2); this is not). ÷30 is the lower of the two common
// readings, so the figure stays a floor. Source entry: `retrenchment-day`.
export const RETRENCHMENT_DAY_DIVISOR = 30

export interface RetrenchmentInput {
  joinDate: string
  lastWorkingDay: string
  /** Basic + DA a month (a floor for s.2(zq) wages). */
  monthlyWages: number
  /** True when the employer gave at least one month's written notice. */
  noticeGiven: boolean
}

export interface RetrenchmentResult {
  /** s.70 needs one year of continuous service. */
  eligible: boolean
  /** Completed years, plus one for a part year over six months. 0 when not eligible. */
  years: number
  /** Whole rupees, s.70(b). */
  compensation: number
  /** Whole rupees, s.70(a): one month's wages when notice was not given. */
  noticePay: number
}

/** Completed years of service, counting a part year over six months as one more. Exactly six months does not. */
export function retrenchmentYears(joinDate: string, lastWorkingDay: string): number {
  const { completedYears } = completedYearsWithDayCount(joinDate, lastWorkingDay)
  const lastAnniversary = addMonths(joinDate, completedYears * 12)
  return completedYears + (lastWorkingDay > addMonths(lastAnniversary, 6) ? 1 : 0)
}

export function retrenchment(input: RetrenchmentInput): RetrenchmentResult {
  const wages = Math.max(0, input.monthlyWages)
  const { completedYears } = completedYearsWithDayCount(input.joinDate, input.lastWorkingDay)
  if (completedYears < 1) return { eligible: false, years: 0, compensation: 0, noticePay: 0 }
  const years = retrenchmentYears(input.joinDate, input.lastWorkingDay)
  return {
    eligible: true,
    years,
    compensation: Math.round((wages / RETRENCHMENT_DAY_DIVISOR) * RETRENCHMENT_DAYS_PER_YEAR * years),
    noticePay: input.noticeGiven ? 0 : Math.round(wages * RETRENCHMENT_NOTICE_MONTHS),
  }
}
