import { describe, expect, it } from 'vitest'
import { SOURCES, sourceById, TOOL_SOURCES } from './sources'
import { TOOLS } from './tools'

const ISO = /^\d{4}-\d{2}-\d{2}$/
const statutory = TOOLS.filter((t) => t.statutory).map((t) => t.slug)
const toolSources = TOOL_SOURCES as Record<string, readonly string[]>

describe('sources registry', () => {
  it('has an entry for every statutory tool', () => {
    expect(statutory.length).toBeGreaterThan(10)
    for (const slug of statutory) expect(toolSources[slug]?.length ?? 0, slug).toBeGreaterThan(0)
  })

  it('names only rules the registry holds', () => {
    for (const [slug, ids] of Object.entries(toolSources)) {
      for (const id of ids) expect(sourceById(id), `${slug} → ${id}`).toBeDefined()
    }
  })

  it('gives every rule a source and a real date', () => {
    for (const s of SOURCES) {
      expect(s.citation.trim() !== '' || s.note === true, `${s.id} has no source`).toBe(true)
      expect(s.checked, s.id).toMatch(ISO)
      expect(Number.isNaN(Date.parse(s.checked)), s.id).toBe(false)
      expect(s.where.trim(), s.id).not.toBe('')
      if (s.status === 'verified') {
        expect(s.doc.trim(), `${s.id}: a verified rule names its document`).not.toBe('')
        expect(s.citation.trim(), `${s.id}: a verified rule has a citation`).not.toBe('')
      }
    }
  })
})
