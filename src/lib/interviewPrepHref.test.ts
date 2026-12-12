import { describe, expect, it } from 'vitest'
import type { Application } from '../tracker/types'
import { CARD_PARAM, cardFor, cardIdFrom, interviewPrepHref } from './interviewPrepHref'

const card: Application = {
  id: '3f2b8c1e-9d4a-4b6f-a1c2-7e5d9f0b1a2c',
  company: 'Acme Corp',
  role: 'Data Analyst',
  stage: 'interviewing',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('interviewPrepHref', () => {
  it('links to the page in each language with only the card id', () => {
    expect(interviewPrepHref(card.id)).toBe(`/interview-prep/?${CARD_PARAM}=${card.id}`)
    expect(interviewPrepHref(card.id, 'hi')).toBe(`/hi/interview-prep/?card=${card.id}`)
  })

  it('never carries company, role or anything typed, even if handed text', () => {
    const href = interviewPrepHref(card.id)
    expect(href).not.toContain('Acme')
    expect(href).not.toContain('Analyst')
    expect(interviewPrepHref('Acme Corp Data Analyst')).toBe('/interview-prep/')
    expect(interviewPrepHref('')).toBe('/interview-prep/')
  })
})

describe('reading the card back', () => {
  it('finds the card on this device by its id', () => {
    expect(cardFor([card], `?card=${card.id}`)?.company).toBe('Acme Corp')
  })

  it('gives nothing for a missing, unknown or odd-shaped id', () => {
    expect(cardFor([card], '')).toBeUndefined()
    expect(cardFor([card], '?card=someone-else')).toBeUndefined()
    expect(cardIdFrom('?card=%3Cscript%3E')).toBeNull()
    expect(cardIdFrom('?company=Acme')).toBeNull()
  })
})
