import { describe, expect, it } from 'vitest'
import { retrenchment } from './retrenchment'

// Hand-derived from IR Code 2020 s.70: 15 days' average pay (÷30 a day) a year,
// a part year over six months counts as a year, and one month's wages in lieu of notice.
describe('retrenchment (IR Code 2020 s.70)', () => {
  it('Neha: 2 Mar 2020 to 12 Dec 2026 on ₹35,000 basic, no notice', () => {
    // 6 completed years to 2 Mar 2026; 2 Sep 2026 + more is over six months, so 7.
    // 35,000 / 30 × 15 × 7 = 1,22,500. Notice pay: 35,000.
    expect(retrenchment({ joinDate: '2020-03-02', lastWorkingDay: '2026-12-12', monthlyWages: 35_000, noticeGiven: false })).toEqual({
      eligible: true,
      years: 7,
      compensation: 122_500,
      noticePay: 35_000,
    })
  })

  it('under one year of service: nothing under s.70', () => {
    expect(retrenchment({ joinDate: '2026-03-01', lastWorkingDay: '2026-12-01', monthlyWages: 40_000, noticeGiven: false })).toEqual({
      eligible: false,
      years: 0,
      compensation: 0,
      noticePay: 0,
    })
  })
})
