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

  it('an unknown week takes the reading that agrees with the user saying gratuity is due', () => {
    expect(auditFnF(FIVE_DAY_LEAVER).gratuityNotOnSheet).toBe(144_231)
  })

  // Same dates, basic + DA ₹45,000 given elsewhere: 45,000 × 15/26 × 5 years
  // = ₹1,29,807.69, rounded to ₹1,29,808. The plain-basic field is ignored for
  // gratuity once basic + DA is known.
  it('uses basic + DA for gratuity when it is known, not the plain basic', () => {
    const r = auditFnF({ ...FIVE_DAY_LEAVER, monthlyBasicDA: 45_000 })
    expect(r.gratuityNotOnSheet).toBe(129_808)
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
})
