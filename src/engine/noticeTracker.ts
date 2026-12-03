import { addDays, daysBetween, lastWorkingDay, nthWorkingDayFrom } from './dates'

export interface NoticeTrackerInput {
  resignDate: string
  noticePeriodDays: number
  asOf: string
}

export type NoticeItemId =
  | 'handover'
  | 'asset-return'
  | 'insurance-end'
  | 'pf-doe'
  | 'fnf-docs'
  | 'relieving-chase'

export interface NoticeMilestone {
  id: NoticeItemId
  dueDate: string
  /** Negative = already due relative to asOf. */
  daysUntilDue: number
}

export interface NoticeTrackerResult {
  lastWorkingDay: string
  daysLeftOnNotice: number
  served: boolean
  milestones: NoticeMilestone[]
  /** When the money owed on leaving falls due by law (see `moneyDueAfter`). */
  moneyDue: MoneyDue
}

export interface MoneyDue {
  /** Wages still owed: the second working day (Monday to Friday) after the last working day. */
  wagesBy: string
  /** Gratuity, where it is owed: 30 days after the last working day. */
  gratuityBy: string
}

/**
 * When the money owed on leaving must be paid.
 *
 * Wages: VERIFIED: 2026-12-03 | Source: Code on Wages, 2019 (Act 29 of 2019)
 * §17(2) https://www.labour.gov.in/static/uploads/2025/06/c328da14bbb15fc4ad571dc33e7a4ab3.pdf
 * — wages of an employee who "has resigned from service" are paid "within two
 * working days of his ... resignation". We count from the last working day,
 * when the resignation takes effect, and skip Saturday and Sunday; a six-day
 * week would make it earlier, never later. §17(3) lets a state set another
 * limit. Claims: §45(2) (compensation up to ten times), §45(6) (three years).
 *
 * Gratuity: VERIFIED: 2026-12-03 | Source: Code on Social Security, 2020
 * §56(3) "within thirty days from the date it becomes payable" (on termination
 * of employment, §53(1)); §56(4) simple interest if late; §56(5) disputes to
 * the competent authority.
 */
export function moneyDueAfter(lwd: string): MoneyDue {
  return { wagesBy: nthWorkingDayFrom(addDays(lwd, 1), 2, 5), gratuityBy: addDays(lwd, 30) }
}

const OFFSETS: { id: NoticeItemId; fromLwd: number }[] = [
  { id: 'handover', fromLwd: -7 },
  { id: 'fnf-docs', fromLwd: -3 },
  { id: 'asset-return', fromLwd: 0 },
  { id: 'insurance-end', fromLwd: 0 },
  { id: 'pf-doe', fromLwd: 0 },
  { id: 'relieving-chase', fromLwd: 7 },
]

/**
 * Notice-period survival dates. Offsets are a packing list, not a statute.
 * Insurance-end and PF date-of-exit sit on LWD because that is when group
 * cover and the old ECR typically stop — portal/practice, not a named section.
 */
export function noticeTracker(input: NoticeTrackerInput): NoticeTrackerResult {
  const notice = Number.isInteger(input.noticePeriodDays) && input.noticePeriodDays >= 1 ? input.noticePeriodDays : 1
  const lwd = lastWorkingDay(input.resignDate, notice)
  const daysLeftOnNotice = daysBetween(input.asOf, lwd)
  const served = daysLeftOnNotice < 0

  const milestones = OFFSETS.map(({ id, fromLwd }) => {
    const dueDate = addDays(lwd, fromLwd)
    return { id, dueDate, daysUntilDue: daysBetween(input.asOf, dueDate) }
  })

  return { lastWorkingDay: lwd, daysLeftOnNotice, served, milestones, moneyDue: moneyDueAfter(lwd) }
}
