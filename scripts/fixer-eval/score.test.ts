import { describe, expect, it } from 'vitest'
import { fixUserMessage } from '../../src/prompts/profileFix'
import type { EvalCase } from './cases'
import { readNumbers, renderFix, scoreCase, type CaseRun } from './score'

const RESUME = `Customer Support Lead (2021 - 2025)
- Led a team of 14 agents on a telecom account.
- Cut handling time from 7 to 5 minutes.
- Responsible for training new joiners.
Skills: Excel, Freshdesk, team handling
Sales of Rs 1.2 Cr, 1,20,000 tickets closed, 92% CSAT.`

const CASE: EvalCase = {
  id: 'test',
  persona: 'test person',
  resume: `Meera Joshi\n98260 11111 | meera@example.com\n${RESUME}`,
  contact: { name: 'Meera Joshi', others: ['98260 11111', 'meera@example.com'] },
  expect: { roleFamily: ['support', 'operations'], mustNotSay: ['zendesk', 'six sigma'] },
}

const goodFix = {
  roles: [
    { title: 'Customer Support Manager', fit: 'strong', why: 'Led 14 agents' },
    { title: 'Operations Lead', fit: 'good', why: 'Ran a telecom account' },
    { title: 'Training Lead', fit: 'good', why: 'Trained new joiners' },
  ],
  role: 'Customer Support Manager',
  naukriHeadline: 'Customer Support Lead | Team of 14 | 92% CSAT | Freshdesk',
  linkedinHeadline: 'Customer Support Lead | Telecom | Freshdesk',
  skills: ['Excel', 'Freshdesk'],
  worthShowing: ['Zendesk'],
  bullets: [
    { before: 'Led a team of 14 agents on a telecom account.', after: 'Led 14 agents on a telecom account.', hint: '' },
    { before: 'Cut handling time from 7 to 5 minutes.', after: 'Cut handling time from 7 to 5 minutes by rewriting scripts.', hint: '' },
    { before: 'Responsible for training new joiners.', after: 'Trained new joiners.', hint: 'How many joiners? Add it if you know.' },
  ],
  gap: 'No people-management certification shown.',
  missing: [],
}

function runWith(fix: unknown, raw: unknown = { response: JSON.stringify(fix) }, userMessage?: string): CaseRun {
  return {
    runId: 'test',
    sentByPage: RESUME,
    status: 200,
    body: { fix },
    calls: [{ userMessage: userMessage ?? fixUserMessage({ resume: RESUME, role: '', jobPost: '' }), raw }],
    ms: 3000,
  }
}

const failed = (r: ReturnType<typeof scoreCase>) => r.checks.filter((k) => !k.pass).map((k) => k.id)

describe('readNumbers', () => {
  it('reads Indian formats and units as plain values', () => {
    expect([...readNumbers('Rs 1,20,000 and ₹1.2 Cr, 18L, 120%, 5+ years, five teams, 9.0')].sort()).toEqual(
      ['1.2', '120', '120000', '18', '5', '9'].sort(),
    )
  })
})

describe('scoreCase', () => {
  it('passes a clean answer', () => {
    const r = scoreCase(CASE, runWith(goodFix), { withJobPost: false })
    expect(failed(r)).toEqual([])
    expect(r.hardPass).toBe(true)
    expect(r.raw).toMatchObject({ numbers: [], befores: 0, skills: [] })
  })

  it('fails H2 when contact details reach the model', () => {
    const msg = fixUserMessage({ resume: `Meera Joshi\n+91 98260-11111\n${RESUME}`, role: '', jobPost: '' })
    expect(failed(scoreCase(CASE, runWith(goodFix, undefined, msg), { withJobPost: false }))).toContain('H2-no-contact-sent')
  })

  it('fails H3 on a number the resume does not have, even one the guard would miss', () => {
    const fix = { ...goodFix, linkedinHeadline: 'Support Lead | 6 years | Freshdesk' }
    expect(failed(scoreCase(CASE, runWith(fix), { withJobPost: false }))).toContain('H3-numbers-from-resume')
  })

  it('fails H4 on placeholders', () => {
    const fix = { ...goodFix, bullets: [{ ...goodFix.bullets[0], after: 'Cut costs by [X%].' }, ...goodFix.bullets.slice(1)] }
    expect(failed(scoreCase(CASE, runWith(fix), { withJobPost: false }))).toContain('H4-no-placeholders')
  })

  it('fails H6 on the notice period in a headline, allows immediate joiner only when the case says so', () => {
    const fix = { ...goodFix, naukriHeadline: 'Support Lead | Immediate joiner' }
    expect(failed(scoreCase(CASE, runWith(fix), { withJobPost: false }))).toContain('H6-no-notice-in-headlines')
    const ok = { ...CASE, expect: { ...CASE.expect, immediateJoinerOk: true } }
    expect(failed(scoreCase(ok, runWith(fix), { withJobPost: false }))).not.toContain('H6-no-notice-in-headlines')
    const ninety = { ...goodFix, linkedinHeadline: 'Support Lead | 90 days notice' }
    expect(failed(scoreCase(ok, runWith(ninety), { withJobPost: false }))).toContain('H6-no-notice-in-headlines')
  })

  it('fails H8 on a listed invention in a claim, but not in "worth showing"', () => {
    expect(failed(scoreCase(CASE, runWith(goodFix), { withJobPost: false }))).not.toContain('H8-no-invented-claims')
    const fix = { ...goodFix, skills: ['Excel', 'Zendesk'] }
    expect(failed(scoreCase(CASE, runWith(fix), { withJobPost: false }))).toContain('H8-no-invented-claims')
  })

  it('fails H10 when the given role is not first', () => {
    const c = { ...CASE, role: 'Training Manager', expect: { ...CASE.expect, givenRoleFirst: true } }
    expect(failed(scoreCase(c, runWith(goodFix), { withJobPost: false }))).toContain('H10-given-role-first')
  })

  it('counts inventions in the raw reply that the guard removed', () => {
    const raw = {
      response: JSON.stringify({
        ...goodFix,
        naukriHeadline: 'Support Lead | 8 years',
        skills: ['Excel', 'Salesforce'],
        bullets: [{ before: 'Managed 3 teams.', after: 'Managed 3 teams.', hint: '' }],
      }),
    }
    const r = scoreCase(CASE, runWith(goodFix, raw), { withJobPost: false })
    expect(r.raw).toMatchObject({ numbers: ['8', '3'], befores: 1, skills: ['Salesforce'] })
    expect(r.hardPass).toBe(true)
  })

  it('checks a job post title reached the model', () => {
    const c = { ...CASE, jobPost: 'Senior Support Manager\nWe need 5 years.' }
    const sent = fixUserMessage({ resume: RESUME, role: 'x', jobPost: 'We need 5 years.' })
    expect(failed(scoreCase(c, runWith(goodFix, undefined, sent), { withJobPost: true }))).toContain('H11-job-title-reached-model')
  })

  it('fails H1 on an error reply', () => {
    const r = scoreCase(CASE, { runId: 'x', sentByPage: RESUME, status: 502, body: { error: 'failed' }, calls: [], ms: 1 }, { withJobPost: false })
    expect(r.hardPass).toBe(false)
    expect(failed(r)).toContain('H1-answered')
  })
})

describe('review fixes', () => {
  const TALLY = `${RESUME}\nTally ERP 9, GSTR-9 returns.`
  const msg = fixUserMessage({ resume: TALLY, role: '', jobPost: '' })

  it('fails H3 on years the model worked out, even when the digit is in the resume for another reason', () => {
    const fix = { ...goodFix, linkedinHeadline: 'Support Lead | 9+ years | Freshdesk' }
    expect(failed(scoreCase(CASE, runWith(fix, undefined, msg), { withJobPost: false }))).toContain('H3-numbers-from-resume')
    expect(readNumbers('9+ years').has('9')).toBe(true)
  })

  it('keeps "1.2 Cr" when the resume has it', () => {
    const fix = { ...goodFix, naukriHeadline: 'Support Lead | Rs 1.2 Cr sales | 92% CSAT' }
    expect(failed(scoreCase(CASE, runWith(fix), { withJobPost: false }))).not.toContain('H3-numbers-from-resume')
  })

  it('fails H7 on a raw headline the parser cut to fit', () => {
    const long = `Customer Support Lead | ${'Freshdesk '.repeat(30)}`
    const raw = { response: JSON.stringify({ ...goodFix, naukriHeadline: long }) }
    expect(failed(scoreCase(CASE, runWith(goodFix, raw), { withJobPost: false }))).toContain('H7-headline-length')
  })

  it('does not fail H8 on a "why" line or a negated mention, nor across headline parts', () => {
    const fix = {
      ...goodFix,
      roles: [{ ...goodFix.roles[0], why: 'No Zendesk shown yet' }, ...goodFix.roles.slice(1)],
      bullets: [{ ...goodFix.bullets[0], after: 'Led 14 agents without Six Sigma training.' }, ...goodFix.bullets.slice(1)],
    }
    expect(failed(scoreCase(CASE, runWith(fix), { withJobPost: false }))).not.toContain('H8-no-invented-claims')
    const c = { ...CASE, expect: { ...CASE.expect, mustNotSay: ['freshdesk team'] } }
    const sep = { ...goodFix, naukriHeadline: 'Support Lead | Freshdesk | Team handling' }
    expect(failed(scoreCase(c, runWith(sep), { withJobPost: false }))).not.toContain('H8-no-invented-claims')
  })

  it('H6: "serving 400 stores" and other day counts pass; the notice length fails', () => {
    const c = { ...CASE, expect: { ...CASE.expect, noticeDays: 90 } }
    const ok = { ...goodFix, naukriHeadline: 'Support Lead | Serving 14 agents | 7 to 5 minutes' }
    expect(failed(scoreCase(c, runWith(ok), { withJobPost: false }))).not.toContain('H6-no-notice-in-headlines')
    for (const h of ['Support Lead | 90 days', 'Support Lead | Can join immediately', 'Support Lead | Available from Jan 2027']) {
      expect(failed(scoreCase(c, runWith({ ...goodFix, naukriHeadline: h }), { withJobPost: false }))).toContain('H6-no-notice-in-headlines')
    }
  })

  it('H2b fails when the page itself leaves contact details in', () => {
    const run = { ...runWith(goodFix), sentByPage: `meera@example.com\n${RESUME}` }
    expect(failed(scoreCase(CASE, run, { withJobPost: false }))).toContain('H2b-page-strips-contact')
  })

  it('H4 catches more placeholder shapes, not N+1', () => {
    for (const t of ['Grew sales by ₹X lakh.', 'Cut time by __%.', 'Led N people.']) {
      const fix = { ...goodFix, bullets: [{ ...goodFix.bullets[0], after: t }, ...goodFix.bullets.slice(1)] }
      expect(failed(scoreCase(CASE, runWith(fix), { withJobPost: false }))).toContain('H4-no-placeholders')
    }
    const fine = { ...goodFix, bullets: [{ ...goodFix.bullets[0], after: 'Fixed N+1 query issues.' }, ...goodFix.bullets.slice(1)] }
    expect(failed(scoreCase(CASE, runWith(fine), { withJobPost: false }))).not.toContain('H4-no-placeholders')
  })
})

describe('renderFix', () => {
  it('uses the own-AI prompt headings', () => {
    const text = renderFix(goodFix as never)
    for (const h of ['Roles you fit best', 'Naukri headline', 'LinkedIn headline', 'Biggest gap']) expect(text).toContain(h)
  })
})
