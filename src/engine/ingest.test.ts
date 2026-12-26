import { describe, expect, it } from 'vitest'
import { ingest, parseIngestPayload, type IngestPayload } from './ingest'

describe('parseIngestPayload', () => {
  it('parses a valid payload with version 1', () => {
    const json = JSON.stringify({
      version: 1,
      generatedFor: 'job-applications',
      applications: [
        {
          company: 'Finlytix',
          role: 'Senior Backend Engineer',
          appliedOn: '2026-07-14',
          source: 'Naukri',
          status: 'Interview scheduled',
          ctcDiscussedLPA: 32,
        },
      ],
    })
    const parsed = parseIngestPayload(json)
    expect(parsed.version).toBe(1)
    expect(parsed.applications).toHaveLength(1)
    expect(parsed.applications[0]?.company).toBe('Finlytix')
  })

  it('throws on malformed JSON', () => {
    expect(() => parseIngestPayload('{ not-json')).toThrowError(/not valid JSON/i)
  })
})

describe('ingest core rules', () => {
  const defaultToday = '2026-07-14'

  it('maps a clean three-row payload with every field and LPA conversion correctly', () => {
    const payload: IngestPayload = {
      version: 1,
      applications: [
        {
          company: 'Finlytix',
          role: 'Senior Backend Engineer',
          appliedOn: '2026-07-14',
          source: 'Naukri',
          status: 'Interview scheduled',
          ctcDiscussedLPA: 32,
        },
        {
          company: 'Nivaan Retail',
          role: 'Product Manager',
          appliedOn: '2026-07-10',
          source: 'LinkedIn',
          status: 'Application submitted',
          ctcDiscussedLPA: 28.5,
        },
        {
          company: 'Corevance',
          role: 'Engineering Lead',
          appliedOn: '2026-07-01',
          source: 'Referral',
          status: 'Offer received',
          ctcDiscussedLPA: 45,
        },
      ],
    }

    const res = ingest(payload, [], { today: defaultToday })

    expect(res.rejected).toEqual([])
    expect(res.accepted).toHaveLength(3)
    expect(res.accepted[0]).toEqual({
      company: 'Finlytix',
      role: 'Senior Backend Engineer',
      stage: 'interviewing',
      appliedOn: '2026-07-14',
      source: 'Naukri',
      ctcDiscussedAnnual: 3200000,
    })
    expect(res.accepted[1]).toEqual({
      company: 'Nivaan Retail',
      role: 'Product Manager',
      stage: 'applied',
      appliedOn: '2026-07-10',
      source: 'LinkedIn',
      ctcDiscussedAnnual: 2850000,
    })
    expect(res.accepted[2]).toEqual({
      company: 'Corevance',
      role: 'Engineering Lead',
      stage: 'offer',
      appliedOn: '2026-07-01',
      source: 'Referral',
      ctcDiscussedAnnual: 4500000,
    })
    expect(res.counts).toEqual({
      'no-company': 0,
      'unreadable-date': 0,
      'out-of-scope': 0,
      'duplicate-in-payload': 0,
      'already-on-board': 0,
    })
  })
})

