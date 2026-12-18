import { describe, expect, it } from 'vitest'
import { FOLLOW_UP_DAYS, dueFollowUps, followUpIn, offersFollowUp, withValidFollowUp } from './followUp'
import type { Application, Stage } from './types'

// Dates hand-checked on a calendar: 14 Dec 2026 is a Monday, 20 Dec a Sunday.
function card(id: string, stage: Stage, followUpOn?: string, closed = false): Application {
  return {
    id,
    company: id,
    role: '',
    stage,
    followUpOn,
    closed: closed ? { reason: 'ghosted', closedOn: '2026-12-01' } : undefined,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  }
}

describe('the follow-up offer', () => {
  it('shows on open cards in Applied and Interviewing only', () => {
    expect(offersFollowUp(card('a', 'applied'))).toBe(true)
    expect(offersFollowUp(card('a', 'interviewing'))).toBe(true)
    for (const stage of ['researching', 'offer', 'decided'] as const) expect(offersFollowUp(card('a', stage))).toBe(false)
    expect(offersFollowUp(card('a', 'applied', undefined, true))).toBe(false)
  })

  it('"In 7 days" from Friday 18 Dec is Friday 25 Dec, across the month end too', () => {
    expect(FOLLOW_UP_DAYS).toBe(7)
    expect(followUpIn('2026-12-18')).toBe('2026-12-25')
    expect(followUpIn('2026-12-28')).toBe('2027-01-04')
  })
})

describe('a stored follow-up that is not a real date', () => {
  it('loses the date and keeps the card', () => {
    const bad = { ...card('a', 'applied'), followUpOn: '2026-13-40' }
    const kept = withValidFollowUp(bad)
    expect(kept.company).toBe('a')
    expect('followUpOn' in kept).toBe(false)
    const good = card('b', 'applied', '2026-12-25')
    expect(withValidFollowUp(good)).toBe(good)
  })
})

describe('the follow-ups on This week', () => {
  const today = '2026-12-16' // Wednesday
  const list = [
    card('Later', 'applied', '2026-12-21'), // next Monday: not this week
    card('Sunday', 'interviewing', '2026-12-20'),
    card('Today', 'applied', '2026-12-16'),
    card('Bravo', 'applied', '2026-12-04'),
    card('Alpha', 'applied', '2026-12-04'),
    card('Monday', 'applied', '2026-12-14'),
    card('Closed', 'applied', '2026-12-10', true),
    card('Offer', 'offer', '2026-12-10'),
    card('None', 'applied'),
  ]

  it('lists open Applied and Interviewing cards due by Sunday, overdue first, earliest first', () => {
    const due = dueFollowUps(list, today)
    expect(due.map((d) => d.company)).toEqual(['Alpha', 'Bravo', 'Monday', 'Today', 'Sunday'])
    expect(due.map((d) => d.overdue)).toEqual([true, true, true, false, false])
  })

  it('a follow-up set on Monday for "In 7 days" is on the next Monday list', () => {
    const set = followUpIn('2026-12-14')
    expect(dueFollowUps([card('Acme', 'applied', set)], '2026-12-14')).toEqual([])
    expect(dueFollowUps([card('Acme', 'applied', set)], '2026-12-21')).toEqual([
      { id: 'Acme', company: 'Acme', due: '2026-12-21', overdue: false },
    ])
  })
})
