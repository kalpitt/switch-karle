/**
 * Runway: how long savings cover fixed costs with no pay coming in.
 * Plain division, no statute: savings ÷ monthly fixed costs = months.
 *
 * Rounding, chosen so the answer never says more time than there is:
 * - Both figures go to whole rupees first: savings rounded down, costs up.
 * - Whole months are rounded down. What is left over is shown as days, a month
 *   counted as 30 days (`RUNWAY_DAYS_PER_MONTH`, a convention for display, not
 *   a calendar), also rounded down.
 *
 * Returns ids and numbers, never English; the laid-off page maps them.
 */
export const RUNWAY_DAYS_PER_MONTH = 30

/**
 * ₹1 lakh crore. Above this the page refuses rather than rounds: up to it,
 * the leftover × 30 stays well inside a safe integer, so the days are exact.
 */
export const RUNWAY_MAX_RUPEES = 1_00_000_00_00_000

/** From this many whole months the page says "more than ten years" instead of a count. */
export const RUNWAY_LONG_MONTHS = 120

export type RunwayStatus =
  /** A runway in months and days (months may be 0). */
  | 'ok'
  /** 120 months or more. */
  | 'long'
  /** Savings are zero: there is no runway. */
  | 'no-savings'
  /** Costs are zero: nothing to divide by. */
  | 'no-costs'
  /** Negative, blank (NaN) or infinite. */
  | 'invalid'
  /** Above `RUNWAY_MAX_RUPEES`. */
  | 'too-large'

export interface RunwayResult {
  status: RunwayStatus
  /** Whole months, rounded down. 0 unless status is `ok` or `long`. */
  months: number
  /** Days left over after the whole months (0 to 29), rounded down. */
  days: number
}

const none = (status: RunwayStatus): RunwayResult => ({ status, months: 0, days: 0 })

export function runway(savings: number, monthlyCosts: number): RunwayResult {
  if (!Number.isFinite(savings) || !Number.isFinite(monthlyCosts) || savings < 0 || monthlyCosts < 0) {
    return none('invalid')
  }
  if (savings > RUNWAY_MAX_RUPEES || monthlyCosts > RUNWAY_MAX_RUPEES) return none('too-large')
  if (monthlyCosts === 0) return none('no-costs')
  const rupees = Math.floor(savings)
  const costs = Math.ceil(monthlyCosts)
  if (rupees === 0) return none('no-savings')
  const months = Math.floor(rupees / costs)
  const left = rupees - months * costs
  const days = Math.floor((left * RUNWAY_DAYS_PER_MONTH) / costs)
  return { status: months >= RUNWAY_LONG_MONTHS ? 'long' : 'ok', months, days }
}
