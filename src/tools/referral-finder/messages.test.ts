import { describe, expect, it } from 'vitest'
import { dictionaries, translate } from '../../i18n'
import { buildMessage, fitsNote, NOTE_LIMIT, noteLength, type MessageFields } from './messages'

const en = (key: string, vars?: Record<string, string | number>) => translate(dictionaries.en, key, vars)
const hi = (key: string, vars?: Record<string, string | number>) => translate(dictionaries.hi, key, vars)

const FULL: MessageFields = {
  company: 'Acme Analytics',
  role: 'Data Analyst',
  name: 'Priya',
  shared: 'Globex Services',
  job: 'JOB-4821',
}

describe('referral messages: filled from what the person typed', () => {
  it('ex-colleague: names the person, the shared company, the target, the role and the job', () => {
    const msg = buildMessage(en, 'colleague', FULL)
    expect(msg.startsWith('Hi Priya,')).toBe(true)
    expect(msg).toContain('We worked together at Globex Services.')
    expect(msg).toContain('I saw you are at Acme Analytics now, and I am applying for the Data Analyst role there.')
    expect(msg).toContain('- Job: JOB-4821')
    expect(msg).toContain('- My resume: attached')
    // The one blank the person always writes in their own words.
    expect(msg).toContain('[two lines on why you fit]')
    expect(msg).not.toContain('{')
  })

  it('alumni: shares the college without claiming they worked together', () => {
    const msg = buildMessage(en, 'alumni', { ...FULL, shared: 'NIT Example' })
    expect(msg).toContain('We are both from NIT Example.')
    expect(msg).not.toMatch(/worked together|hope you are well/i)
    expect(msg).toContain('- Job: JOB-4821')
  })

  it('stranger: says plainly they have not met, and claims no connection', () => {
    const msg = buildMessage(en, 'stranger', FULL)
    expect(msg).toBe(
      'Hi Priya, I am applying for Data Analyst at Acme Analytics. We have not met. Could I send you a short message about a referral? No pressure. Thank you.',
    )
    expect(msg).not.toMatch(/worked together|both from|we met|remember/i)
  })

  it('leaves visible [brackets] for anything not typed, never an empty gap', () => {
    const msg = buildMessage(en, 'colleague', { company: 'Acme', role: '', name: '', shared: '', job: '' })
    expect(msg).toContain('Hi [Name],')
    expect(msg).toContain('We worked together at [where you worked together].')
    expect(msg).toContain('I am applying for a role there.')
    expect(msg).toContain('- Job: [job link or job ID]')
    expect(buildMessage(en, 'alumni', { ...FULL, shared: ' ' })).toContain('We are both from [your college].')
    expect(buildMessage(en, 'stranger', { ...FULL, role: '' })).toContain('I am applying to Acme Analytics.')
  })

  it('Hindi: the same facts, filled in, with no English placeholder left', () => {
    const msg = buildMessage(hi, 'colleague', FULL)
    expect(msg.startsWith('नमस्ते Priya,')).toBe(true)
    expect(msg).toContain('हमने Globex Services में साथ काम किया था।')
    expect(msg).toContain('मैंने वहाँ Data Analyst role के लिए apply किया है।')
    expect(msg).toContain('- Job: JOB-4821')
    expect(buildMessage(hi, 'stranger', { ...FULL, name: '' })).toContain('नमस्ते [नाम],')
  })
})

describe('the stranger note fits LinkedIn’s connection-note limit', () => {
  it('the limit is 200 characters (LinkedIn Help, read 2026-12-11)', () => {
    expect(NOTE_LIMIT).toBe(200)
  })

  it('fits with ordinary names, in both languages, with and without a role', () => {
    const typical = { ...FULL, name: 'Priya Raghunathan', role: 'Senior Data Analyst', company: 'Acme Analytics India' }
    for (const t of [en, hi]) {
      for (const f of [typical, { ...typical, role: '' }]) {
        const note = buildMessage(t, 'stranger', f)
        expect(noteLength(note), note).toBeLessThanOrEqual(NOTE_LIMIT)
        expect(fitsNote(note)).toBe(true)
      }
    }
  })

  it('flags a note that runs past the limit, so the page can say so', () => {
    const long = buildMessage(en, 'stranger', { ...FULL, company: 'A'.repeat(120) })
    expect(noteLength(long)).toBeGreaterThan(NOTE_LIMIT)
    expect(fitsNote(long)).toBe(false)
  })

  it('counts an emoji once, not as two UTF-16 units', () => {
    expect(noteLength('ab😀')).toBe(3)
  })
})
