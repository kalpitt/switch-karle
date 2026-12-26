import { describe, expect, it } from 'vitest'
import type { Application } from '../tracker/types'
import { interviewPrepHref } from './interviewPrepHref'

const card: Application = {
  id: '3f2b8c1e-9d4a-4b6f-a1c2-7e5d9f0b1a2c',
  company: 'Acme Corp',
  role: 'Data Analyst',
  stage: 'interviewing',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('interviewPrepHref', () => {
  it('never carries company, role or anything typed, even if handed text', () => {
    const href = interviewPrepHref(card.id)
    expect(href).not.toContain('Acme')
    expect(href).not.toContain('Analyst')
    expect(interviewPrepHref('Acme Corp Data Analyst')).toBe('/interview-prep/')
    expect(interviewPrepHref('')).toBe('/interview-prep/')
  })
})
