import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { dictionaries } from '../i18n'
import { STATE_NAMES } from '../engine/professionalTax'
import type { StateCode } from '../engine/types'
import { INFO_PAGES } from './infoPages'
import { CORRECTIONS, FNF_LAYOFF_SOURCES, FNF_MODE_SOURCES, offerSources, ptSourceId, RENDER_TIME_SOURCES, SOURCES, sourceById, TOOL_SOURCES, verifiedRange } from './sources'
import { TOOLS } from './tools'
import { HINDI_PENDING } from '../i18n/hi-pending'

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

  it('has no duplicate ids', () => {
    expect(new Set(SOURCES.map((s) => s.id)).size).toBe(SOURCES.length)
  })

  it('has words for every rule, note and correction in both languages', () => {
    const keys = [
      ...SOURCES.map((s) => `source.${s.id}`),
      ...SOURCES.filter((s) => s.note).map((s) => `sourceNote.${s.id}`),
      ...SOURCES.map((s) => `sources.status.${s.status}`),
      ...CORRECTIONS.map((c) => `corrections.${c.id}`),
    ]
    for (const key of keys) {
      expect(dictionaries.en[key]?.trim(), key).toBeTruthy()
      // A key waiting for the Hindi pass shows in English on Hindi pages (AGENTS.md rule 4 exception).
      if (!HINDI_PENDING.includes(key)) expect(dictionaries.hi[key]?.trim(), key).toBeTruthy()
    }
  })

  it('gives every state a professional-tax entry', () => {
    for (const state of Object.keys(STATE_NAMES) as StateCode[]) {
      expect(sourceById(ptSourceId(state)), state).toBeDefined()
    }
    expect(ptSourceId('KA')).toBe('pt-KA')
    expect(ptSourceId('MH')).toBe('pt-other')
  })

  it('names the gratuity-in-CTC convention only when gratuity is inside the CTC', () => {
    expect(offerSources(TOOL_SOURCES.decoder, true)).toContain('gratuity-accrual')
    expect(offerSources(TOOL_SOURCES.decoder, false)).not.toContain('gratuity-accrual')
    expect(offerSources(TOOL_SOURCES.decoder, false)).toHaveLength(TOOL_SOURCES.decoder.length - 1)
  })

  it('dates the footer chip from verified rules only', () => {
    const { from, to } = verifiedRange()
    const verified = SOURCES.filter((s) => s.status === 'verified').map((s) => s.checked)
    expect(from).toBe([...verified].sort()[0])
    expect(to).toBe([...verified].sort().at(-1))
    expect(from <= to).toBe(true)
  })

  it("gives the F&F checker's row every rule either mode shows, and nothing else", () => {
    const both = new Set([...FNF_MODE_SOURCES.checker, ...FNF_MODE_SOURCES.estimate, ...FNF_LAYOFF_SOURCES])
    expect([...TOOL_SOURCES['fnf-checker']].sort()).toEqual([...both].sort())
    expect(FNF_MODE_SOURCES.estimate).toContain('final-month-salary')
    expect(FNF_MODE_SOURCES.checker).not.toContain('final-month-salary')
    expect(sourceById('final-month-salary')?.status).toBe('convention')
  })

  it('dates every correction', () => {
    for (const c of CORRECTIONS) expect(c.date, c.id).toMatch(ISO)
  })
})

/**
 * PRODUCT.md rule 3: a statutory figure shows its receipt. Every statutory
 * tool's screen renders <Receipt> (the Decoder's lives in Results.tsx).
 */
describe('receipts on screen', () => {
  const screenOf = (slug: string) =>
    slug === 'decoder' ? '../components/Results.tsx' : `../tools/${slug}/index.tsx`

  it.each(statutory)('%s renders a receipt', (slug) => {
    const src = readFileSync(new URL(screenOf(slug), import.meta.url), 'utf8')
    expect(src).toMatch(/<Receipt\b/)
  })

  // An engine that takes off professional tax makes the state's PT entry part
  // of the answer, so the receipt names it (TR2-05).
  const PT_ENGINES = /from '\.\.\/\.\.\/engine\/(salary|hike|variable|taxDeclaration|compare|relocation)'/
  const usesPt = statutory.filter((slug) =>
    PT_ENGINES.test(readFileSync(new URL(`../tools/${slug}/index.tsx`, import.meta.url), 'utf8')),
  )

  it('finds the tools built on a professional-tax engine', () => {
    expect(usesPt).toEqual(
      expect.arrayContaining(['decoder', 'real-hike', 'variable-reality', 'tax-declaration', 'bonus-clawback', 'esop-reality', 'form16-shock']),
    )
  })

  it.each(usesPt)('%s names the professional-tax source on its receipt', (slug) => {
    const src = readFileSync(new URL(screenOf(slug), import.meta.url), 'utf8')
    expect(src).toMatch(/ptSourceId\(/)
  })

  // The Sources page says where each rule is used. Rules added at render time
  // are listed in RENDER_TIME_SOURCES; the files must agree with it (TR2-11).
  const allScreens = [...TOOLS.map((x) => x.slug), 'home']
  const fileOf = (slug: string) => (slug === 'home' ? '../tools/plan/index.tsx' : screenOf(slug))
  const exists = (slug: string) => {
    try {
      return readFileSync(new URL(fileOf(slug), import.meta.url), 'utf8')
    } catch {
      return ''
    }
  }

  it('lists every tool that adds professional tax at render time, and only those', () => {
    const found = allScreens.filter((slug) => /ptSourceId\(/.test(exists(slug)))
    expect([...found].sort()).toEqual([...RENDER_TIME_SOURCES.pt].sort())
  })

  it('lists every screen that adds the last-working-day convention at render time, and only those', () => {
    const fixed = toolSources
    const found = allScreens.filter(
      (slug) => /'last-working-day'/.test(exists(slug)) && !(fixed[slug] ?? []).includes('last-working-day'),
    )
    expect([...found].sort()).toEqual([...RENDER_TIME_SOURCES['last-working-day']].sort())
  })
})

describe('info pages', () => {
  it('never take a tool slug or the hi slug', () => {
    for (const page of INFO_PAGES) {
      expect(page).not.toBe('hi')
      expect(TOOLS.some((t) => t.slug === page), page).toBe(false)
    }
  })
})
