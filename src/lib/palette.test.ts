import { describe, expect, it } from 'vitest'
import { filterPalette, paletteItems } from './palette'
import { TOOLS } from '../data/tools'
import { dictionaries } from '../i18n'

describe('palette', () => {
  it('matches ROADMAP examples across the full tool registry', () => {
    const items = paletteItems(TOOLS, (s) => `/${s}/`)
    const label = (k: string) => dictionaries.en[k] ?? k

    // 'quit' reaches the plan first (when to quit is its whole question), then the
    // resignation letter, notice buyout, notice tracker and gratuity
    const quitSlugs = filterPalette(items, 'quit', label).map((i) => i.slug)
    expect(quitSlugs[0]).toBe('plan')
    expect(quitSlugs).toContain('resignation-letter')
    expect(quitSlugs).toContain('notice-buyout')
    expect(quitSlugs).toContain('notice-tracker')
    expect(quitSlugs).toContain('gratuity')
    // …and not ESOP reality, whose keyword "equity" merely contains the letters
    expect(quitSlugs).not.toContain('esop-reality')

    const resignSlugs = filterPalette(items, 'resign', label).map((i) => i.slug)
    expect(resignSlugs[0]).toBe('resignation-letter')
    expect(resignSlugs).toContain('notice-buyout')
    expect(resignSlugs).toContain('notice-tracker')

    // 'hike' reaches real-hike first, and offer-comparison within results
    const hikeSlugs = filterPalette(items, 'hike', label).map((i) => i.slug)
    expect(hikeSlugs[0]).toBe('real-hike')
    expect(hikeSlugs).toContain('offer-comparison')

    // 'in-hand', 'in hand', 'inhand' all reach decoder first and return the exact same results
    const inHand1 = filterPalette(items, 'in-hand', label).map((i) => i.slug)
    const inHand2 = filterPalette(items, 'in hand', label).map((i) => i.slug)
    const inHand3 = filterPalette(items, 'inhand', label).map((i) => i.slug)
    expect(inHand1[0]).toBe('decoder')
    expect(inHand2).toEqual(inHand1)
    expect(inHand3).toEqual(inHand1)

    // a word in a title beats a word in someone else's description
    expect(filterPalette(items, 'fake', label)[0]!.slug).toBe('fake-offer')
    expect(filterPalette(items, 'bond', label)[0]!.slug).toBe('bond-scanner')
    expect(filterPalette(items, 'pf', label)[0]!.slug).toBe('epf-transfer')
    // 'hr' no longer matches every description containing "three" or "through"
    expect(filterPalette(items, 'hr', label).length).toBeLessThan(8)

    // the plan is findable by what people call it
    for (const q of ['plan', 'my dates', 'when to resign', 'join date', 'calendar']) {
      expect(filterPalette(items, q, label)[0]!.slug, q).toBe('plan')
    }

    // the old names still find the renamed tools (COPY-05)
    const oldNames: [string, string][] = [
      ['decoder', 'decoder'],
      ['offer decoder', 'decoder'],
      ['real hike', 'real-hike'],
      ['variable reality', 'variable-reality'],
      ['esop reality', 'esop-reality'],
      ['relocation', 'relocation'],
      ['fake offer scanner', 'fake-offer'],
      ['bond scanner', 'bond-scanner'],
      ['f&f checker', 'fnf-checker'],
      ['two form-16 shock', 'form16-shock'],
      ['manager conversation', 'manager-script'],
      ['decline after yes', 'decline-accepted'],
      ['buyout ask', 'buyout-ask'],
      ['handover doc', 'handover-doc'],
      ['relieving chaser', 'relieving-chaser'],
      ['notice tracker', 'notice-tracker'],
      ['mask text', 'redactor'],
      ['clause library', 'clause-library'],
      ['insurance gap', 'insurance-gap'],
      ['tracker', 'tracker'],
      ['prompt studio', 'prompts'],
      ['scripts', 'what-to-say'],
    ]
    for (const [q, slug] of oldNames) {
      expect(filterPalette(items, q, label).map((i) => i.slug), q).toContain(slug)
    }
    expect(filterPalette(items, 'all tools', label)[0]!.slug).toBe('tools')

    // no resume promises: Prompt Studio has no resume template
    expect(filterPalette(items, 'resume', label).map((i) => i.slug)).not.toContain('prompts')

    // 'job' returns a sensible set rather than every tool
    const jobSlugs = filterPalette(items, 'job', label).map((i) => i.slug)
    expect(jobSlugs.length).toBeGreaterThanOrEqual(2)
    expect(jobSlugs.length).toBeLessThan(TOOLS.length / 2)
  })
})

