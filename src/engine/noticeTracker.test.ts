import { describe, expect, it } from 'vitest'
import { moneyDueAfter, noticeTracker } from './noticeTracker'
import { lastWorkingDay } from './dates'

describe('noticeTracker', () => {
  it('90-day notice from 2026-06-01: LWD 2026-08-30; mid-notice has days left', () => {
    const r = noticeTracker({
      resignDate: '2026-06-01',
      noticePeriodDays: 90,
      asOf: '2026-07-01',
    })
    expect(r.lastWorkingDay).toBe(lastWorkingDay('2026-06-01', 90))
    // 1 June + 90: 29 days to 30 June, 31 to 31 July, 30 more to 30 August.
    expect(r.lastWorkingDay).toBe('2026-08-30')
    expect(r.served).toBe(false)
    expect(r.daysLeftOnNotice).toBe(60)
    expect(r.milestones.map((m) => m.id)).toEqual([
      'handover',
      'fnf-docs',
      'asset-return',
      'insurance-end',
      'pf-doe',
      'relieving-chase',
    ])
    expect(r.milestones.find((m) => m.id === 'asset-return')?.dueDate).toBe('2026-08-30')
    expect(r.milestones.find((m) => m.id === 'relieving-chase')?.dueDate).toBe('2026-09-06')
    expect(r.milestones.find((m) => m.id === 'handover')?.dueDate).toBe('2026-08-23')
  })

  it('after LWD the notice is served', () => {
    const r = noticeTracker({
      resignDate: '2026-06-01',
      noticePeriodDays: 90,
      asOf: '2026-08-31',
    })
    expect(r.served).toBe(true)
    expect(r.daysLeftOnNotice).toBe(-1)
  })

  // Hand-derived: Code on Wages s.17(2) two working days; Code on Social Security s.56(3) 30 days.
  it('money due: wages on the 2nd weekday after the last day, gratuity 30 days after', () => {
    // LWD Sunday 30 Aug 2026 -> Mon 31 Aug (1), Tue 1 Sep (2).
    expect(moneyDueAfter('2026-08-30')).toEqual({ wagesBy: '2026-09-01', gratuityBy: '2026-09-29' })
    // LWD Thursday 28 Jan 2027 -> Fri 29 Jan (1), Mon 1 Feb (2); 28 Jan + 30 = 27 Feb.
    expect(moneyDueAfter('2027-01-28')).toEqual({ wagesBy: '2027-02-01', gratuityBy: '2027-02-27' })
    // LWD Friday 31 Dec 2027 -> Mon 3 Jan (1), Tue 4 Jan 2028 (2); +30 = 30 Jan 2028.
    expect(moneyDueAfter('2027-12-31')).toEqual({ wagesBy: '2028-01-04', gratuityBy: '2028-01-30' })
    expect(noticeTracker({ resignDate: '2026-06-01', noticePeriodDays: 90, asOf: '2026-07-01' }).moneyDue.wagesBy).toBe('2026-09-01')
  })
})
