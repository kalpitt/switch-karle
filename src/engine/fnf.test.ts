import { describe, expect, it } from 'vitest'
import { auditFnF, disputeItems, estimateFnF, ESTIMATE_NOT_INCLUDED } from './fnf'

describe('auditFnF', () => {
  it('₹50k salary, ₹25k notice recovery, no gratuity → net ₹25k + notice flag', () => {
    const r = auditFnF({
      joinDate: '2020-01-01',
      lastWorkingDay: '2024-06-30',
      monthlyBasic: 40_000,
      monthlyGross: 50_000,
      unpaidLeaveDays: 0,
      payslipLines: [{ id: 'salary', label: 'Salary', amount: 50_000, kind: 'earning' }],
      recoveries: [{ id: 'notice-recovery', label: 'Notice recovery', amount: 25_000, kind: 'deduction' }],
      gratuityEligible: false,
    })
    expect(r.lines).toEqual([
      { id: 'salary', label: 'Salary', kind: 'earning', claimed: 50_000, recomputed: 50_000, delta: 0 },
    ])
    expect(r.netPayable).toBe(25_000)
    expect(r.flags.some((f) => f.id === 'notice-recovery')).toBe(true)
    expect(r.flags.some((f) => f.id === 'negative-net')).toBe(false)
  })

  it('adds gratuity earning when eligible and recomputes unpaid leave', () => {
    const r = auditFnF({
      joinDate: '2019-08-01',
      lastWorkingDay: '2024-08-01',
      monthlyBasic: 100_000,
      monthlyGross: 120_000,
      unpaidLeaveDays: 2,
      payslipLines: [
        { id: 'salary', label: 'Salary', amount: 100_000, kind: 'earning' },
        { id: 'unpaid-leave', label: 'Unpaid leave', amount: 8_500, kind: 'deduction' },
      ],
      recoveries: [],
      gratuityEligible: true,
    })
    const unpaidRecomputed = 2 * (120_000 / 30)
    const unpaidLine = r.lines.find((l) => l.id === 'unpaid-leave')
    expect(unpaidLine?.recomputed).toBeCloseTo(unpaidRecomputed)
    // Gratuity is eligible but NOT on the claimed sheet: it must surface as a
    // flag and never be appended into the lines or the net (master plan 3.2).
    expect(r.lines.some((l) => l.id === 'gratuity')).toBe(false)
    const missing = r.flags.find((f) => f.id === 'gratuity-missing')!
    expect(missing.severity).toBe('amber')
    expect(missing.params?.amount).toBe('2,88,462')
    // Net excludes the unclaimed gratuity: salary − unpaid leave only.
    expect(r.netPayable).toBe(100_000 - unpaidRecomputed)
  })
})

/**
 * Joined 12 Jan 2022, left 2 Oct 2026 on a five-day week: four years plus
 * exactly the 190th working day (Mon-Fri) counted from the 12 Jan 2026
 * anniversary — s.54(B)(a) counts days actually worked, not calendar days —
 * past the 190-working-day line and short of the 240th (17 Oct 2026, the
 * six-day reading). Gratuity is due, ₹1,44,231 on ₹50,000 basic. The checker
 * called gratuity() without a work week, got the six-day default, recomputed
 * ₹0, and told the user their missing gratuity "works out to about ₹0" with
 * nothing in the mail.
 */
describe('gratuity in the F&F checker follows the work week', () => {
  const FIVE_DAY_LEAVER = {
    joinDate: '2022-01-12',
    lastWorkingDay: '2026-10-02',
    monthlyBasic: 50_000,
    monthlyGross: 100_000,
    unpaidLeaveDays: 0,
    payslipLines: [{ id: 'salary', label: 'Salary', amount: 100_000, kind: 'earning' as const }],
    recoveries: [],
    gratuityEligible: true,
  }

  it('a five-day week at 4 years and 200 days is owed gratuity, and the mail asks for it', () => {
    const input = { ...FIVE_DAY_LEAVER, workWeekDays: 5 as const }
    const r = auditFnF(input)
    expect(r.gratuityNotOnSheet).toBe(144_231)
    // One total (2026-12-03): the sheet's ₹1,00,000 salary plus the ₹1,44,231 it left off.
    expect(r.netPayable).toBe(100_000)
    expect(r.totalWithMissingGratuity).toBe(244_231)
    expect(disputeItems(input, r).map((d) => [d.id, d.kind])).toEqual([['gratuity', 'missing']])
  })

  it('an unknown week takes the reading that agrees with the user saying gratuity is due', () => {
    expect(auditFnF(FIVE_DAY_LEAVER).gratuityNotOnSheet).toBe(144_231)
  })

  it('a known six-day week at the same date is not yet eligible, and says nothing rather than ₹0', () => {
    const r = auditFnF({ ...FIVE_DAY_LEAVER, workWeekDays: 6 })
    expect(r.gratuityNotOnSheet).toBe(0)
    expect(r.flags.map((f) => f.id)).not.toContain('gratuity-missing')
  })

  // Same dates, basic + DA ₹45,000 given elsewhere: 45,000 × 15/26 × 5 years
  // = ₹1,29,807.69, rounded to ₹1,29,808. The plain-basic field is ignored for
  // gratuity once basic + DA is known.
  it('uses basic + DA for gratuity when it is known, not the plain basic', () => {
    const r = auditFnF({ ...FIVE_DAY_LEAVER, monthlyBasicDA: 45_000 })
    expect(r.gratuityNotOnSheet).toBe(129_808)
  })

  it('falls back to the plain basic when basic + DA is missing or zero', () => {
    expect(auditFnF({ ...FIVE_DAY_LEAVER, monthlyBasicDA: 0 }).gratuityNotOnSheet).toBe(144_231)
  })
})

/**
 * The door and the gratuity tool both ask "does the Code on Social Security
 * reach this employer" (ten or more employees) and save the answer to the
 * shared current-job record as `coveredByAct`. The F&F checker never read it:
 * `auditFnF` called `gratuity()` with `coveredByAct: true` hardcoded, so a
 * user who told the door their employer never had ten employees still got a
 * "missing gratuity" flag and a claimed floor amount the Code does not
 * actually guarantee them.
 */
describe('auditFnF respects the door\'s coveredByAct answer', () => {
  const NOT_COVERED = {
    joinDate: '2019-08-01',
    lastWorkingDay: '2025-02-17',
    monthlyBasic: 100_000,
    monthlyGross: 100_000,
    unpaidLeaveDays: 0,
    payslipLines: [{ id: 'salary', label: 'Salary', amount: 100_000, kind: 'earning' as const }],
    recoveries: [],
    gratuityEligible: true,
  }

  it('coveredByAct: false → no gratuity on the sheet and no gratuity-missing flag', () => {
    const r = auditFnF({ ...NOT_COVERED, coveredByAct: false })
    expect(r.gratuityNotOnSheet).toBe(0)
    expect(r.flags.map((f) => f.id)).not.toContain('gratuity-missing')
  })

  it('coveredByAct left unset still behaves as covered (default unchanged)', () => {
    const r = auditFnF(NOT_COVERED)
    expect(r.gratuityNotOnSheet).toBeGreaterThan(0)
    expect(r.flags.map((f) => f.id)).toContain('gratuity-missing')
  })
})

describe('disputeItems', () => {
  const base = {
    joinDate: '2021-08-01',
    lastWorkingDay: '2026-08-31',
    monthlyBasic: 80_000,
    monthlyGross: 150_000,
    unpaidLeaveDays: 0,
    payslipLines: [{ id: 'salary', label: 'Salary', amount: 150_000, kind: 'earning' as const }],
    recoveries: [],
    gratuityEligible: false,
  }

  it('is empty when the sheet reconciles — no dispute is invented', () => {
    expect(disputeItems(base, auditFnF(base))).toEqual([])
  })

  it('names a gratuity the sheet never listed as missing money', () => {
    const input = { ...base, gratuityEligible: true }
    const items = disputeItems(input, auditFnF(input))
    const gratuity = items.find((i) => i.id === 'gratuity')
    expect(gratuity?.kind).toBe('missing')
    expect(gratuity?.claimed).toBe(0)
    expect(gratuity?.recomputed).toBeGreaterThan(0)
    expect(gratuity?.delta).toBeLessThan(0)
  })

  it('asks about a notice recovery even though it is not a mismatch', () => {
    const input = {
      ...base,
      recoveries: [{ id: 'notice', label: 'Notice recovery', amount: 300_000, kind: 'deduction' as const }],
    }
    const items = disputeItems(input, auditFnF(input))
    expect(items.map((i) => i.kind)).toContain('notice-recovery')
  })

  it('never drafts a mail asking to be charged a deduction the sheet did not take', () => {
    // Unpaid leave the sheet never deducted is money you were not charged.
    // It belongs in the on-screen audit, not in a letter to HR.
    const notCharged = { ...base, unpaidLeaveDays: 5 }
    const result = auditFnF(notCharged)
    expect(result.lines.some((l) => l.id === 'unpaid-leave' && l.delta < 0)).toBe(true)
    expect(disputeItems(notCharged, result)).toEqual([])
  })

  it('raises an earning the sheet paid short', () => {
    const shortPaid = {
      ...base,
      payslipLines: [{ id: 'salary', label: 'Salary', amount: 150_000, kind: 'earning' as const }],
    }
    const result = auditFnF(shortPaid)
    // Force a gap the way a real sheet would: recomputed salary is the claim,
    // so use unpaid leave to make the deduction side over-charge instead.
    const overCharged = {
      ...shortPaid,
      unpaidLeaveDays: 2,
      payslipLines: [
        { id: 'salary', label: 'Salary', amount: 150_000, kind: 'earning' as const },
        { id: 'unpaid-leave', label: 'Unpaid leave', amount: 40_000, kind: 'deduction' as const },
      ],
    }
    const items = disputeItems(overCharged, auditFnF(overCharged))
    expect(items.find((i) => i.id === 'unpaid-leave')?.kind).toBe('short')
    expect(disputeItems(shortPaid, result)).toEqual([])
  })
})

/**
 * Estimate mode (2026-11-28): someone laid off with no settlement sheet yet.
 * Every figure below is worked by hand from the rules, before the code.
 *
 * Final month = monthly gross x (day of month of the last working day) /
 * (days in that month). Gratuity = 15/26 x basic (+ DA) x payable years, the
 * same gratuity() the checker uses. Leave = days x basic / 30. Each line is
 * rounded to the rupee and the total is the sum of the rounded lines, so the
 * lines on screen add up to the total on screen.
 */
describe('estimateFnF', () => {
  // Neha: joined 2 Mar 2020, last day 12 Dec 2026, basic 35,000, gross 85,000.
  const NEHA = {
    joinDate: '2020-03-02',
    lastWorkingDay: '2026-12-12',
    monthlyBasic: 35_000,
    monthlyGross: 85_000,
    unpaidLeaveDays: 0,
    leaveDays: 0,
    recoveries: [],
  }

  it("Neha: 12 days' salary plus 7 years' gratuity, ₹1,74,249", () => {
    // Salary: 85,000 x 12 / 31 = 32,903.23 -> 32,903.
    // Gratuity: 6 completed years on 2 Mar 2026; 2 Mar to 12 Dec is more than
    // six months, so 7 payable years (s.53(2) Expl.3).
    // 15/26 x 35,000 x 7 = 3,675,000 / 26 = 1,41,346.15 -> 1,41,346.
    // Total: 32,903 + 1,41,346 = 1,74,249.
    const r = estimateFnF(NEHA)
    expect(r.lines).toEqual([
      { id: 'salary-final-month', amount: 32_903 },
      { id: 'gratuity', amount: 141_346 },
    ])
    expect(r.total).toBe(174_249)
    expect(r.payableYears).toBe(7)
    expect(r.notIncluded).toEqual(['notice-pay', 'severance', 'bonus', 'reimbursements'])
    expect(ESTIMATE_NOT_INCLUDED).toEqual(r.notIncluded)
  })

  it('laid off with no notice: adds layoff pay and a month of notice pay (IR Code s.70)', () => {
    // Layoff pay: 7 years (as gratuity above) x 15 x 35,000 / 30 = 1,22,500.
    // Notice pay: one month's basic, 35,000.
    // Total: 1,74,249 + 1,22,500 + 35,000 = 3,31,749.
    const r = estimateFnF({ ...NEHA, laidOff: { noticeGiven: false, worker: true } })
    expect(r.lines).toEqual([
      { id: 'salary-final-month', amount: 32_903 },
      { id: 'gratuity', amount: 141_346 },
      { id: 'retrenchment', amount: 122_500 },
      { id: 'notice-pay', amount: 35_000 },
    ])
    expect(r.total).toBe(331_749)
    expect(r.retrenchment).toEqual({ eligible: true, years: 7, compensation: 122_500, noticePay: 35_000 })
  })

  it('laid off: notice given drops notice pay; basic + DA is the base when known', () => {
    // 40,000 / 30 x 15 x 7 = 1,40,000.
    const r = estimateFnF({ ...NEHA, monthlyBasicDA: 40_000, laidOff: { noticeGiven: true, worker: true } })
    expect(r.lines.filter((l) => l.id === 'retrenchment' || l.id === 'notice-pay')).toEqual([{ id: 'retrenchment', amount: 140_000 }])
  })

  it('laid off but not a "worker" (managerial, admin, or a supervisor over ₹18,000): no s.70 lines', () => {
    const r = estimateFnF({ ...NEHA, laidOff: { noticeGiven: false, worker: false } })
    expect(r.lines.map((l) => l.id)).toEqual(['salary-final-month', 'gratuity'])
    expect(r.retrenchment).toBeNull()
  })

  it('laid off under a year: no s.70 lines, and the result says not eligible', () => {
    const r = estimateFnF({ ...NEHA, joinDate: '2026-03-01', laidOff: { noticeGiven: false, worker: true } })
    expect(r.lines.map((l) => l.id)).toEqual(['salary-final-month', 'gratuity'])
    expect(r.retrenchment?.eligible).toBe(false)
  })

  it('adds leave at basic / 30 a day and takes off unpaid leave and recoveries', () => {
    // Leave: 18 x 35,000 / 30 = 21,000 exactly.
    // Unpaid leave: 2 x 85,000 / 30 = 5,666.67 -> 5,667, taken off.
    // Recovery: 5,000, taken off.
    // Total: 32,903 + 1,41,346 + 21,000 - 5,667 - 5,000 = 1,84,582.
    const r = estimateFnF({
      ...NEHA,
      leaveDays: 18,
      unpaidLeaveDays: 2,
      recoveries: [{ id: 'laptop', label: 'Laptop', amount: 5_000, kind: 'deduction' as const }],
    })
    expect(r.lines).toEqual([
      { id: 'salary-final-month', amount: 32_903 },
      { id: 'gratuity', amount: 141_346 },
      { id: 'leave-encashment', amount: 21_000 },
      { id: 'unpaid-leave', amount: -5_667 },
      { id: 'laptop', amount: -5_000 },
    ])
    expect(r.total).toBe(184_582)
  })

  it('under five years: gratuity is ₹0 and the total is the final month alone', () => {
    // Joined 16 Jan 2023, last day 12 Dec 2026: 3 completed years, short of
    // 4 years plus 190 working days. Gratuity 0, payable years 0.
    // Salary: 60,000 x 12 / 31 = 23,225.81 -> 23,226.
    const r = estimateFnF({ ...NEHA, joinDate: '2023-01-16', monthlyBasic: 30_000, monthlyGross: 60_000 })
    expect(r.lines).toEqual([
      { id: 'salary-final-month', amount: 23_226 },
      { id: 'gratuity', amount: 0 },
    ])
    expect(r.total).toBe(23_226)
    expect(r.payableYears).toBe(0)
  })

  it('a last day at the end of a month is a full month of gross', () => {
    // 31 / 31, 28 / 28 and, in a leap year, 29 / 29.
    for (const lastWorkingDay of ['2026-12-31', '2027-02-28', '2028-02-29']) {
      expect(estimateFnF({ ...NEHA, lastWorkingDay }).lines[0]).toEqual({ id: 'salary-final-month', amount: 85_000 })
    }
    // 1 Feb 2027: 85,000 x 1 / 28 = 3,035.71 -> 3,036.
    expect(estimateFnF({ ...NEHA, lastWorkingDay: '2027-02-01' }).lines[0]!.amount).toBe(3_036)
  })

  it('works gratuity out whatever the checker toggle says, and on basic + DA when known', () => {
    // 15/26 x 40,000 x 7 = 4,200,000 / 26 = 1,61,538.46 -> 1,61,538.
    const r = estimateFnF({ ...NEHA, monthlyBasicDA: 40_000 })
    expect(r.lines.find((l) => l.id === 'gratuity')?.amount).toBe(161_538)
    expect(estimateFnF({ ...NEHA, monthlyBasicDA: 0 }).lines.find((l) => l.id === 'gratuity')?.amount).toBe(141_346)
  })

  it('an employer the Code does not reach pays no statutory gratuity', () => {
    const r = estimateFnF({ ...NEHA, coveredByAct: false })
    expect(r.lines.find((l) => l.id === 'gratuity')?.amount).toBe(0)
    expect(r.payableYears).toBe(0)
    expect(r.total).toBe(32_903)
  })

  it('a six-day week at 4 years and 200 working days is not yet eligible; a five-day week is', () => {
    // Same dates as the checker golden above: joined 12 Jan 2022, left 2 Oct 2026.
    // Five-day week: 15/26 x 50,000 x 5 = 1,44,230.77 -> 1,44,231.
    const leaver = { ...NEHA, joinDate: '2022-01-12', lastWorkingDay: '2026-10-02', monthlyBasic: 50_000 }
    expect(estimateFnF(leaver).lines.find((l) => l.id === 'gratuity')?.amount).toBe(144_231)
    expect(estimateFnF({ ...leaver, workWeekDays: 6 }).lines.find((l) => l.id === 'gratuity')?.amount).toBe(0)
  })

  it('ignores negative or missing figures rather than paying them', () => {
    const r = estimateFnF({ ...NEHA, leaveDays: -4, unpaidLeaveDays: Number.NaN })
    expect(r.lines.map((l) => l.id)).toEqual(['salary-final-month', 'gratuity'])
    expect(r.total).toBe(174_249)
  })
})
