/**
 * "Common questions" under a page (2026-12-16): the questions people type
 * into a search box before they find the tool, answered in a few plain lines
 * on the page that already does the work. Not new pages: each guide sits on
 * an existing tool or step page, so a search lands where the answer can be
 * worked out.
 *
 * Copy lives in the dictionaries as `guide.<id>.title`, `guide.<id>.q<n>`,
 * `guide.<id>.a<n>` and, where an item links on, `guide.<id>.link<n>`.
 * A statutory or legal sentence here restates a rule already traced to a
 * primary document (a `src/data/sources.ts` entry named in `rests`, or a
 * VERIFIED marker in the engine), with that document as its `source`; it
 * never adds one. Everything else is framed as guidance.
 */
import type { Lang } from '../i18n'
import { PLAN_PAGE } from './tools'

export interface GuideItem {
  /** Another page this answer leads to: a tool slug (What to say situations too), the plan (`resign-date`) or a step page (`start/<id>`). */
  link?: string
  /** The primary document, for an answer that states a rule. `label` is a citation, Latin in both languages. */
  source?: { href: string; label: string }
  /** The `src/data/sources.ts` entry this answer restates, when it states a rule. */
  rests?: string
}

export interface Guide {
  id: string
  items: readonly GuideItem[]
}

const CBIC_178 = 'https://cbic-gst.gov.in/pdf/cir-178-08-2022-cgst.pdf'
const ADARSH_KALHIA = 'https://indiankanoon.org/doc/53365697/'
const IR_CODE = 'https://www.labour.gov.in/static/uploads/2025/07/682a44b5426bff2c1f4943ee1b2fd566.pdf'
const WAGES_CODE = 'https://www.labour.gov.in/static/uploads/2025/06/c328da14bbb15fc4ad571dc33e7a4ab3.pdf'

/** Keyed by the page's `current` (a tool slug, or `start/<id>` for a step page). */
export const GUIDES: Readonly<Record<string, Guide>> = {
  'notice-buyout': {
    id: 'notice-buyout',
    items: [
      {},
      { rests: 'notice-buyout-divisor' },
      // Traced in the noticeBuyout.ts marker and the ARCHITECTURE.md table (VERIFIED 2026-11-28).
      { source: { href: ADARSH_KALHIA, label: 'Adarsh Kalhia v. WAPCOS, Delhi HC, W.P.(C) 8328/2026, 31 Aug 2026' } },
      { rests: 'notice-pay-tax', source: { href: CBIC_178, label: 'CBIC Circular 178/10/2022-GST, para 7.5; Nandinho Rebello v. DCIT, ITAT Ahmedabad, 2017; Income-tax Act, 2025 s.18(1)(b)(i)' } },
      { link: 'early-release' },
      { link: 'buyout-ask' },
    ],
  },
  'referral-finder': {
    id: 'referral-finder',
    items: [{}, {}, {}, { link: 'this-week' }],
  },
  'real-hike': {
    id: 'real-hike',
    items: [{}, {}, { link: 'expected-ctc' }, { link: 'variable-reality' }],
  },
  // Resigning before an offer (2026-12-17). Guidance only: no statutory claim.
  'start/leaving': {
    id: 'no-offer',
    items: [{}, { link: PLAN_PAGE }, { link: 'notice-period-reply' }, { link: 'insurance-gap' }],
  },
  'start/laid-off': {
    id: 'laid-off',
    items: [
      { link: 'fnf-checker', rests: 'retrenchment', source: { href: IR_CODE, label: 'Industrial Relations Code, 2020 s.70, s.2(zr)' } },
      { rests: 'wages-on-exit', source: { href: WAGES_CODE, label: 'Code on Wages, 2019 s.17(2)' } },
      { link: 'insurance-gap' },
      { link: 'layoff-reason' },
      { link: 'this-week' },
    ],
  },
}

export const guideFor = (current: string): Guide | undefined => GUIDES[current]

/** Dictionary key of one part of one item, counted from 1. */
export const guideKey = (guide: Guide, part: 'q' | 'a' | 'link', n: number): string => `guide.${guide.id}.${part}${n}`

/** FAQPage JSON-LD in the page's language, from the same strings the page shows. */
export function guideJsonLd(current: string, dict: Record<string, string>, lang: Lang): Record<string, unknown> | undefined {
  const guide = guideFor(current)
  if (!guide) return undefined
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: lang === 'hi' ? 'hi-IN' : 'en-IN',
    mainEntity: guide.items.map((_, i) => ({
      '@type': 'Question',
      name: dict[guideKey(guide, 'q', i + 1)],
      acceptedAnswer: { '@type': 'Answer', text: dict[guideKey(guide, 'a', i + 1)] },
    })),
  }
}
