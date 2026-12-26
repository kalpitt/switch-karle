import { describe, expect, it } from 'vitest'
import { cliffs, switchCalendar } from '../../engine/switchCalendar'
import { isGratuityCliff } from './fork'
import { gratuityToSpeakOf, weekChangesADate } from './fork'
import { questionsSubmittable, whatADateLoses } from './fork'

/** Both gratuity readings for a join date, as the door computes them. */
const fork = (joinDate: string, asOf: string) =>
  cliffs({ joinDate, noticePeriodDays: 90, asOf }).filter(isGratuityCliff)

describe('the week is asked only when it changes a date', () => {
  it('is asked when both readings are still ahead', () => {
    expect(weekChangesADate(fork('2023-04-10', '2026-10-31'), '2026-10-31', 60)).toBe(true)
  })
})

describe('the gratuity reading the screen may name', () => {
  const both = fork('2022-01-12', '2026-10-31')

  it('is none while the fork is live and unanswered', () => {
    expect(gratuityToSpeakOf(both, undefined, true)).toBeNull()
  })
})

describe('questionsSubmittable', () => {
  const today = '2026-09-19'
  it('refuses a blank date and a notice of zero', () => {
    expect(questionsSubmittable('', 90, today)).toBe(false)
    expect(questionsSubmittable('2022-01-12', 0, today)).toBe(false)
  })
})

describe('whatADateLoses (the Leave sooner card names what that date loses)', () => {
  // Joined 13 June 2022, 60 days notice, hike in April: gratuity is safe from a
  // last working day of 5 March 2027, the hike from 1 May 2027.
  const cliffs = switchCalendar({ joinDate: '2022-06-13', noticePeriodDays: 60, hikeCreditMonth: 4, workWeekDays: 5, coveredByAct: true, asOf: '2026-12-03' }).cliffs
  it('11 February keeps gratuity and loses only the hike', () => {
    expect(whatADateLoses(cliffs, '2027-02-11', '2026-12-03', 60)).toBe('hike')
  })
})
