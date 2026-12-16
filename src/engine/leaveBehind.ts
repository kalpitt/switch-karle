/**
 * What you leave behind by moving now, and the joining bonus to ask for
 * (2026-12-17). Plain addition of amounts the person types, no statute and no
 * figure of ours: shares or options that vest after the last working day, a
 * bonus or variable pay paid only to people still on the rolls, a joining
 * bonus to repay, a notice buyout, and anything else.
 *
 * Rounding:
 * - Each amount goes to whole rupees, up: the ask should never fall short.
 * - The ask is the total rounded up to the next ₹1,000
 *   (`LEAVE_BEHIND_ASK_STEP`), a convention for a clean figure, not a rule.
 *
 * Returns ids and numbers, never English; the page maps them.
 */
export const LEAVE_BEHIND_ITEMS = ['shares', 'bonus', 'payback', 'buyout', 'other'] as const
export type LeaveBehindItem = (typeof LEAVE_BEHIND_ITEMS)[number]

export type LeaveBehindInput = Readonly<Record<LeaveBehindItem, number>>

/** The ask rounds up to a multiple of this. */
export const LEAVE_BEHIND_ASK_STEP = 1_000

/** ₹1 lakh crore. Above this the page refuses rather than adds. */
export const LEAVE_BEHIND_MAX_RUPEES = 1_00_000_00_00_000

export type LeaveBehindStatus =
  /** At least one amount above zero. */
  | 'ok'
  /** Every amount is zero: nothing is left behind. */
  | 'nothing'
  /** Negative, blank (NaN) or infinite. */
  | 'invalid'
  /** An amount above `LEAVE_BEHIND_MAX_RUPEES`. */
  | 'too-large'

export interface LeaveBehindResult {
  status: LeaveBehindStatus
  /** The amounts above zero, whole rupees, in `LEAVE_BEHIND_ITEMS` order. */
  items: readonly { id: LeaveBehindItem; amount: number }[]
  /** Sum of `items`. */
  total: number
  /** `total` rounded up to the next `LEAVE_BEHIND_ASK_STEP`. */
  ask: number
}

const none = (status: LeaveBehindStatus): LeaveBehindResult => ({ status, items: [], total: 0, ask: 0 })

export function leaveBehind(input: LeaveBehindInput): LeaveBehindResult {
  const values = LEAVE_BEHIND_ITEMS.map((id) => input[id])
  if (values.some((v) => !Number.isFinite(v) || v < 0)) return none('invalid')
  if (values.some((v) => v > LEAVE_BEHIND_MAX_RUPEES)) return none('too-large')
  const items = LEAVE_BEHIND_ITEMS.map((id) => ({ id, amount: Math.ceil(input[id]) })).filter((x) => x.amount > 0)
  if (items.length === 0) return none('nothing')
  const total = items.reduce((sum, x) => sum + x.amount, 0)
  const ask = Math.ceil(total / LEAVE_BEHIND_ASK_STEP) * LEAVE_BEHIND_ASK_STEP
  return { status: 'ok', items, total, ask }
}
