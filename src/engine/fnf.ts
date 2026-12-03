import { dayOfMonth } from './dates'
import { gratuity } from './gratuity'
import { leaveEncash } from './leaveEncash'
import { retrenchment, type RetrenchmentResult } from './retrenchment'

export interface FnFPayslipLine {
  id: string
  label: string
  amount: number
  kind: 'earning' | 'deduction'
}

export interface FnFInput {
  joinDate: string
  lastWorkingDay: string
  monthlyBasic: number
  /**
   * Monthly basic + dearness allowance, when the user has given it anywhere
   * (the plan's "what this is worth" or the gratuity tool). Gratuity is paid
   * on wages, which are basic + DA, so the gratuity line uses this figure and
   * falls back to `monthlyBasic` only when it is missing.
   */
  monthlyBasicDA?: number
  monthlyGross: number
  unpaidLeaveDays: number
  payslipLines: FnFPayslipLine[]
  recoveries: FnFPayslipLine[]
  gratuityEligible: boolean
  /**
   * 5 or 6, from the shared current-job record when the door has asked it.
   * Unknown means the five-day reading: the user has said gratuity is due, and
   * the six-day default would recompute four years and 200 days to ₹0.
   */
  workWeekDays?: 5 | 6
  /**
   * Whether the Code on Social Security's gratuity chapter reaches this
   * employer (the ten-employee threshold), from the shared current-job
   * record. Unset means covered — matches `gratuity()`'s own default and
   * this input's pre-existing behaviour for callers that never learned this
   * field existed.
   */
  coveredByAct?: boolean
}

export interface FnFAuditLine {
  /** Stable id the island translates (e.g. salary, unpaid-leave, gratuity). */
  id: string
  label: string
  /** Which side of the sheet the line sits on. Decides who a gap favours. */
  kind: 'earning' | 'deduction'
  claimed: number
  recomputed: number
  delta: number
}

export interface FnFFlag {
  id: string
  severity: 'red' | 'amber'
  /** Values interpolated into the i18n strings keyed by this flag's id. */
  params?: Record<string, string>
}

export interface FnFResult {
  lines: FnFAuditLine[]
  netPayable: number
  flags: FnFFlag[]
  /** Gratuity the recomputation found that the sheet never listed. 0 when none. */
  gratuityNotOnSheet: number
  /** One total: the recomputed net plus that missing gratuity, so the person sees everything owed in one number. */
  totalWithMissingGratuity: number
}

/**
 * One thing a settlement mail should ask about.
 * `short` — the sheet leaves you worse off: an earning paid under the
 *   recomputation, or a deduction taken over it.
 * `over` — an earning paid above the recomputation; worth naming in writing so
 *   it cannot come back as a recovery later.
 * `missing` — an earning the sheet does not show at all.
 * `notice-recovery` — money taken back, whose basis is worth pinning down.
 */
export type DisputeKind = 'short' | 'over' | 'missing' | 'notice-recovery'

export interface DisputeItem {
  /** Audit-line id, or the flag id for items that are not lines. */
  id: string
  kind: DisputeKind
  claimed: number
  recomputed: number
  /** claimed − recomputed. Negative means the sheet is short. */
  delta: number
}

// CANDIDATE: unpaid-leave recovery = (monthly gross / 30) × unpaid days. Contract may differ.
// No statute fixes the /30 divisor. Code on Wages, 2019 s.20(2) caps an absence deduction: it may
// not bear to the wage-period's wages "a larger proportion than the period for which he was absent
// bears to the total period within such wage-period during which by the terms of his employment he
// was required to work". s.18(3) caps all deductions in a wage period at 50% of wages. Gross/30 is
// under the s.20(2) cap on a working-day count and can sit slightly above it in a 31-day month if
// the contract counts calendar days. https://www.labour.gov.in/static/uploads/2025/06/c328da14bbb15fc4ad571dc33e7a4ab3.pdf
// (checked 2026-10-24; in force 21-Nov-2025).

const DAYS_IN_MONTH = 30

function clampNonNeg(n: number): number {
  if (!Number.isFinite(n)) return 0
  return Math.max(0, n)
}

function unpaidLeaveRecovery(monthlyGross: number, unpaidLeaveDays: number): number {
  return clampNonNeg(unpaidLeaveDays) * (clampNonNeg(monthlyGross) / DAYS_IN_MONTH)
}

export function auditFnF(input: FnFInput): FnFResult {
  const recomputedById = new Map<string, number>()

  if (input.unpaidLeaveDays > 0) {
    recomputedById.set('unpaid-leave', unpaidLeaveRecovery(input.monthlyGross, input.unpaidLeaveDays))
  }

  if (input.gratuityEligible) {
    const g = gratuity({
      lastDrawnBasicDA: input.monthlyBasicDA != null && input.monthlyBasicDA > 0 ? input.monthlyBasicDA : input.monthlyBasic,
      joinDate: input.joinDate,
      exitDate: input.lastWorkingDay,
      coveredByAct: input.coveredByAct ?? true,
      workWeekDays: input.workWeekDays ?? 5,
    })
    recomputedById.set('gratuity', g.amount)
  }

  const lines: FnFAuditLine[] = []
  let earnings = 0
  let deductions = 0
  let gratuityNotOnSheet = 0
  const flags: FnFFlag[] = []

  for (const line of input.payslipLines) {
    const claimed = clampNonNeg(line.amount)
    const recomputed = recomputedById.has(line.id) ? recomputedById.get(line.id)! : claimed
    if (recomputedById.has(line.id)) recomputedById.delete(line.id)

    lines.push({
      id: line.id,
      label: line.label,
      kind: line.kind,
      claimed,
      recomputed,
      delta: claimed - recomputed,
    })

    if (line.kind === 'earning') earnings += recomputed
    else deductions += recomputed
  }

  for (const [id, recomputed] of recomputedById) {
    // A gratuity the sheet never claimed is money NOT on the sheet: surface it
    // as a flag, never append it into the net (master plan §9.3).
    if (id === 'gratuity') {
      // Nothing due on these dates is not a missing line. "About ₹0" is noise.
      if (recomputed <= 0) continue
      gratuityNotOnSheet = recomputed
      flags.push({
        id: 'gratuity-missing',
        severity: 'amber',
        params: { amount: formatINRPlain(recomputed) },
      })
      continue
    }
    lines.push({ id, label: id, kind: 'deduction', claimed: 0, recomputed, delta: -recomputed })
    if (id === 'unpaid-leave') deductions += recomputed
  }

  const recoveryTotal = input.recoveries.reduce((sum, r) => sum + clampNonNeg(r.amount), 0)
  const netPayable = earnings - deductions - recoveryTotal

  if (netPayable < 0) {
    flags.push({
      id: 'negative-net',
      severity: 'red',
      params: { amount: formatINRPlain(Math.abs(netPayable)) },
    })
  }

  for (const recovery of input.recoveries) {
    if (/notice/i.test(recovery.id) || /notice/i.test(recovery.label)) {
      flags.push({
        id: 'notice-recovery',
        severity: 'amber',
        params: { amount: formatINRPlain(clampNonNeg(recovery.amount)) },
      })
      break
    }
  }

  return { lines, netPayable, flags, gratuityNotOnSheet, totalWithMissingGratuity: netPayable + gratuityNotOnSheet }
}

/**
 * What a settlement mail should ask about, in the order it should ask.
 * Every gap between claimed and recomputed, then gratuity the sheet omitted,
 * then any notice recovery. Empty when the sheet reconciles — there is no
 * dispute to draft, and the tool says so rather than inventing one.
 */
export function disputeItems(input: FnFInput, result: FnFResult): DisputeItem[] {
  const items: DisputeItem[] = []

  for (const line of result.lines) {
    const delta = Math.round(line.delta)
    if (delta === 0) continue
    const item = { id: line.id, claimed: line.claimed, recomputed: line.recomputed, delta: line.delta }
    if (line.kind === 'earning') {
      if (line.claimed === 0) items.push({ ...item, kind: 'missing' })
      else if (delta < 0) items.push({ ...item, kind: 'short' })
      else items.push({ ...item, kind: 'over' })
      continue
    }
    // A deduction bigger than the recomputation leaves you short and is worth
    // asking about. One the sheet did not take is money you were not charged:
    // it shows in the audit table, but a mail asking to be charged for it is
    // not a draft this tool will write for you.
    if (delta > 0) items.push({ ...item, kind: 'short' })
  }

  if (result.gratuityNotOnSheet > 0) {
    items.push({
      id: 'gratuity',
      kind: 'missing',
      claimed: 0,
      recomputed: result.gratuityNotOnSheet,
      delta: -result.gratuityNotOnSheet,
    })
  }

  for (const recovery of input.recoveries) {
    const amount = clampNonNeg(recovery.amount)
    if (amount > 0 && (/notice/i.test(recovery.id) || /notice/i.test(recovery.label))) {
      items.push({ id: recovery.id, kind: 'notice-recovery', claimed: amount, recomputed: amount, delta: 0 })
      break
    }
  }

  return items
}

/**
 * Estimate mode (2026-11-28): what someone with no settlement sheet yet, often
 * someone laid off, should expect HR to pay. Not an audit: there is nothing
 * claimed to compare against, so every line is our own working.
 */
export interface FnFEstimateInput {
  joinDate: string
  lastWorkingDay: string
  monthlyBasic: number
  /** Basic + DA from the shared record. Gratuity uses it when known, as `auditFnF` does. */
  monthlyBasicDA?: number
  monthlyGross: number
  unpaidLeaveDays: number
  /** Earned leave left at the last day. 0 or less adds no leave line. */
  leaveDays: number
  recoveries: FnFPayslipLine[]
  workWeekDays?: 5 | 6
  coveredByAct?: boolean
  /**
   * Set when the employer ended the job (a layoff). `worker` is false when the
   * person said they mainly manage or do admin work, or supervise on more than
   * ₹18,000 a month: IR Code s.2(zr) leaves them out of s.70.
   */
  laidOff?: { noticeGiven: boolean; worker: boolean }
}

export interface FnFEstimateLine {
  /** `salary-final-month`, `gratuity`, `retrenchment`, `notice-pay`, `leave-encashment`, `unpaid-leave`, or a recovery's id. */
  id: string
  /** Whole rupees. Negative for money taken off (unpaid leave, recoveries). */
  amount: number
}

/** Money a settlement may hold that this estimate cannot work out from pay and dates. */
export const ESTIMATE_NOT_INCLUDED = ['notice-pay', 'severance', 'bonus', 'reimbursements'] as const

export interface FnFEstimate {
  lines: FnFEstimateLine[]
  /** Sum of the rounded lines, so the lines on screen add up to it. */
  total: number
  /** Years gratuity is paid on (Code s.53(2)); 0 when none is due on these dates. */
  payableYears: number
  notIncluded: readonly (typeof ESTIMATE_NOT_INCLUDED)[number][]
  /** The s.70 working when a covered worker was laid off; null otherwise. */
  retrenchment: RetrenchmentResult | null
}

// CONVENTION: final month's salary = monthly gross x (day of month of the last
// working day) / (calendar days in that month). No statute fixes how a part
// month is paid; payroll practice and the contract decide (some pay on a
// 30-day month or on working days). Source entry: `final-month-salary` in
// src/data/sources.ts. Deliberately not the unpaid-leave ÷ 30 above.
function finalMonthSalary(monthlyGross: number, lastWorkingDay: string): number {
  const { day, daysInMonth } = dayOfMonth(lastWorkingDay)
  return clampNonNeg(monthlyGross) * (day / daysInMonth)
}

export function estimateFnF(input: FnFEstimateInput): FnFEstimate {
  const g = gratuity({
    lastDrawnBasicDA: input.monthlyBasicDA != null && input.monthlyBasicDA > 0 ? input.monthlyBasicDA : input.monthlyBasic,
    joinDate: input.joinDate,
    exitDate: input.lastWorkingDay,
    coveredByAct: input.coveredByAct ?? true,
    workWeekDays: input.workWeekDays ?? 5,
  })

  const lines: FnFEstimateLine[] = [
    { id: 'salary-final-month', amount: Math.round(finalMonthSalary(input.monthlyGross, input.lastWorkingDay)) },
    // Always listed, ₹0 included: the page says why none is due on these dates.
    { id: 'gratuity', amount: g.amount },
  ]

  // Layoff money (IR Code s.70) on basic + DA, the same floor gratuity uses.
  let layoff: RetrenchmentResult | null = null
  if (input.laidOff?.worker) {
    layoff = retrenchment({
      joinDate: input.joinDate,
      lastWorkingDay: input.lastWorkingDay,
      monthlyWages: input.monthlyBasicDA != null && input.monthlyBasicDA > 0 ? input.monthlyBasicDA : input.monthlyBasic,
      noticeGiven: input.laidOff.noticeGiven,
    })
    if (layoff.eligible) {
      lines.push({ id: 'retrenchment', amount: layoff.compensation })
      if (layoff.noticePay > 0) lines.push({ id: 'notice-pay', amount: layoff.noticePay })
    }
  }

  const leaveDays = clampNonNeg(input.leaveDays)
  if (leaveDays > 0) {
    // Gross only. The exemption needs service and salary history this mode does not ask.
    const leave = leaveEncash({ balanceDays: leaveDays, monthlyBasic: input.monthlyBasic, dailyBasis: '30', reason: 'resignation' })
    lines.push({ id: 'leave-encashment', amount: Math.round(leave.gross) })
  }

  const unpaid = Math.round(unpaidLeaveRecovery(input.monthlyGross, input.unpaidLeaveDays))
  if (unpaid > 0) lines.push({ id: 'unpaid-leave', amount: -unpaid })

  for (const recovery of input.recoveries) {
    const amount = Math.round(clampNonNeg(recovery.amount))
    if (amount > 0) lines.push({ id: recovery.id, amount: -amount })
  }

  return {
    lines,
    total: lines.reduce((sum, line) => sum + line.amount, 0),
    payableYears: g.payableYears,
    notIncluded: ESTIMATE_NOT_INCLUDED,
    retrenchment: layoff,
  }
}

/** Plain en-IN grouping without the ₹ glyph — the i18n string owns the currency mark. */
function formatINRPlain(n: number): string {
  return n.toLocaleString('en-IN')
}
