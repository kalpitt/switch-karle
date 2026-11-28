import { describe, expect, it } from 'vitest'
import { noticeTracker } from '../../engine/noticeTracker'
import { noticeTone } from './tone'

// Resigned 1 October 2026 with 90 days' notice: last working day 30 December 2026.
const on = (asOf: string) => noticeTracker({ resignDate: '2026-10-01', noticePeriodDays: 90, asOf })

describe('the notice countdown carries a warning only when something is late (round 3)', () => {
  it('is neutral mid-notice with nothing overdue', () => {
    expect(noticeTone(on('2026-11-01'), [])).toBe('neutral')
  })

  it('is amber when a task date has passed and the task is not ticked', () => {
    // Handover is due 7 days before the last working day: 23 December 2026.
    expect(noticeTone(on('2026-12-25'), [])).toBe('amber')
  })

  it('goes back to neutral once the late task is ticked', () => {
    expect(noticeTone(on('2026-12-25'), ['handover'])).toBe('neutral')
  })

  it('is leaf once the notice is served', () => {
    expect(noticeTone(on('2027-01-20'), [])).toBe('leaf')
  })

  it('is neutral with no result', () => {
    expect(noticeTone(null, [])).toBe('neutral')
  })
})
