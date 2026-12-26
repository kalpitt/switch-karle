import { describe, expect, it } from 'vitest'
import { buildDatesIcs, type IcsEvent } from './ics'

/** The link the UI builds from SITE + BASE in site.config.mjs. Never typed here either. */
const SITE_URL = 'https://kalpit.me/switch-karle/'
const NOW = new Date(Date.UTC(2026, 8, 7, 4, 30, 0))

/** Ravi's file: the check-in that can bring him back, his cliffs, and his date. */
const RAVI: IcsEvent[] = [
  { uid: 'check-in', date: '2026-09-14', title: 'Check my dates' },
  { uid: 'cliff-gratuity', date: '2026-10-02', title: 'Gratuity: safe from today' },
  { uid: 'cliff-hike', date: '2027-05-31', title: 'Hike lands this month' },
  { uid: 'resign', date: '2027-06-01', title: 'Resign today', description: 'Notice: 90 days' },
]

function unfold(ics: string): string {
  return ics.replace(/\r\n /g, '')
}

describe('buildDatesIcs', () => {
  it('every event is all-day, with DTEND on the day after DTSTART', () => {
    const ics = buildDatesIcs(RAVI, SITE_URL, NOW)
    expect(ics).toContain('DTSTART;VALUE=DATE:20270601')
    expect(ics).toContain('DTEND;VALUE=DATE:20270602')
    // Month end, and a leap day, are where a naive +1 breaks.
    expect(ics).toContain('DTSTART;VALUE=DATE:20270531')
    expect(ics).toContain('DTEND;VALUE=DATE:20270601')
    const leap = buildDatesIcs([{ uid: 'x', date: '2028-02-29', title: 'A' }], SITE_URL, NOW)
    expect(leap).toContain('DTEND;VALUE=DATE:20280301')
    const yearEnd = buildDatesIcs([{ uid: 'x', date: '2026-12-31', title: 'A' }], SITE_URL, NOW)
    expect(yearEnd).toContain('DTEND;VALUE=DATE:20270101')
    expect(ics).not.toContain('DTSTART:')
    expect(ics).not.toMatch(/DTSTART[^\r\n]*T\d{6}/)
  })

  it('folds a long line at 75 octets without splitting a Hindi character', () => {
    const hindi = 'इस्तीफ़ा देने का दिन, नोटिस पीरियड नब्बे दिन का है और आख़िरी दिन अगस्त में'
    const ics = buildDatesIcs([{ uid: 'resign', date: '2027-06-01', title: hindi }], SITE_URL, NOW)
    for (const line of ics.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    }
    expect(ics).not.toContain('�')
    expect(unfold(ics)).toContain(`SUMMARY:${hindi.replace(/,/g, '\\,')}`)
  })
})
