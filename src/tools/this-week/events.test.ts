import { describe, expect, it } from 'vitest'
import { buildDatesIcs } from '../../lib/ics'
import { dictionaries, translate } from '../../i18n'
import { thisWeekIcsEvent } from './events'

const en = (key: string) => translate(dictionaries.en, key)
const hi = (key: string) => translate(dictionaries.hi, key)
const NOW = new Date(Date.UTC(2026, 11, 11, 6, 0, 0))

describe('this-week.ics', () => {
  it('downloaded on Friday 11 Dec 2026 starts Monday 14 Dec and repeats 12 Mondays', () => {
    const ics = buildDatesIcs([thisWeekIcsEvent('2026-12-11', en)], 'https://switchkarle.fyi/this-week/', NOW)
    expect(ics).toContain('DTSTART;VALUE=DATE:20261214\r\n')
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO;COUNT=12\r\n')
    expect(ics).toContain('UID:this-week@switchkarle.fyi\r\n')
    expect(ics).toContain('URL:https://switchkarle.fyi/this-week/\r\n')
  })

  it('downloaded on a Monday starts that day', () => {
    expect(thisWeekIcsEvent('2026-12-14', en).date).toBe('2026-12-14')
  })

  it('has a translated title in both languages, with no rupee figure', () => {
    for (const t of [en, hi]) {
      const e = thisWeekIcsEvent('2026-12-11', t)
      expect(e.title).not.toMatch(/this-week\./)
      expect(`${e.title} ${e.description}`).not.toMatch(/₹|\d/)
    }
  })
})
