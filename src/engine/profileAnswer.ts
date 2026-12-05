/**
 * Reads the answer the person's own AI wrote for the profile fixer (option C,
 * decided 2026-12-05). They copy the whole answer and paste it back; this finds
 * each part by the numbered headings prompt v4 asks for (src/prompts/profileFix.ts),
 * so the page can turn it into steps. Not JSON on purpose: the answer has to be
 * readable for people who never come back, and a heading survives formatting
 * that would break JSON (curly quotes, a missing comma).
 *
 * Tolerant of what copying does: "## 2. Naukri resume headline", "**2. Naukri
 * resume headline**", "2) Naukri resume headline:", code fences or none. A heading is known by
 * its words, so a lost or wrong number does not matter.
 *
 * Returns ids and the AI's own text. No English of ours lives here.
 */

export type PartId =
  | 'roles'
  | 'naukriHeadline'
  | 'naukriSkills'
  | 'naukriSummary'
  | 'linkedinHeadline'
  | 'linkedinAbout'
  | 'rewrites'
  | 'learn'
  | 'gap'
  | 'questions'

/** In the order prompt v4 numbers them, 1 to 10. */
export const PART_ORDER: PartId[] = [
  'roles',
  'naukriHeadline',
  'naukriSkills',
  'naukriSummary',
  'linkedinHeadline',
  'linkedinAbout',
  'rewrites',
  'learn',
  'gap',
  'questions',
]

/** The parts the person pastes somewhere, in the order the steps take them. */
export const PASTE_PARTS: PartId[] = ['naukriHeadline', 'naukriSkills', 'naukriSummary', 'linkedinHeadline', 'linkedinAbout', 'rewrites']

/** Limits the site itself enforces, where a primary source gives one. */
export const PART_LIMITS: Partial<Record<PartId, number>> = {
  // Naukri's own blog: "within 250 characters" (naukri.com/blog/resume-headline-examples-for-naukri).
  naukriHeadline: 250,
  // LinkedIn headline 220, About 2,600: widely reported; LinkedIn's help pages give no figure.
  linkedinHeadline: 220,
  linkedinAbout: 2600,
}

export interface Rewrite {
  before: string
  after: string
  /** The question the AI asked under it, if any. */
  ask: string
}

export interface Answer {
  /** Each part found, by id: the text to paste (code fence taken off). */
  parts: Partial<Record<PartId, string>>
  rewrites: Rewrite[]
  /** How many of the paste parts were found. */
  found: number
}

/** Heading words, for an answer whose numbers were lost. Checked in this order. */
const BY_WORDS: [PartId, RegExp][] = [
  ['naukriHeadline', /naukri.*headline|resume headline/i],
  ['naukriSkills', /key skills|naukri.*skills/i],
  ['naukriSummary', /profile summary|naukri.*summary/i],
  ['linkedinHeadline', /linkedin.*headline/i],
  ['linkedinAbout', /linkedin.*about|^about$/i],
  ['rewrites', /lines? rewritten|rewritten|resume lines/i],
  ['roles', /roles? (?:i|you) fit/i],
  ['learn', /worth learning/i],
  ['gap', /biggest gap/i],
  ['questions', /questions/i],
]

const FENCE = /^\s*(?:```|~~~)/

/** A heading line's id, or null. The line has lost any markdown already. */
function headingId(line: string): PartId | null {
  const t = line
    .replace(/^\s*#{1,6}\s*/, '')
    .replace(/^\s*[*_]{1,3}/, '')
    .replace(/[*_]{1,3}\s*:?\s*$/, '')
    .replace(/:\s*$/, '')
    .trim()
  if (t.length === 0 || t.length > 60) return null
  const numbered = /^(\d{1,2})\s*[.)]\s*(.*)$/.exec(t)
  if (numbered) {
    // A numbered line is a heading only when its words name a part: a numbered
    // list item inside a part ("1. Docker") is not one.
    const words = numbered[2]!
    return BY_WORDS.find(([, re]) => re.test(words))?.[0] ?? null
  }
  // No number: only a short line that is wholly a heading counts.
  if (t.length > 40) return null
  return BY_WORDS.find(([, re]) => re.test(t))?.[0] ?? null
}

/** The text of a part: inside its first code fence if it has one, else the whole of it. */
function pasteText(lines: string[]): string {
  const start = lines.findIndex((l) => FENCE.test(l))
  if (start !== -1) {
    const end = lines.findIndex((l, i) => i > start && FENCE.test(l))
    return lines
      .slice(start + 1, end === -1 ? undefined : end)
      .join('\n')
      .trim()
  }
  return lines
    .join('\n')
    .trim()
    .replace(/^["“](.*)["”]$/s, '$1')
    .trim()
}

const BEFORE = /^\s*[*_-]*\s*(?:before|old)\s*[*_]*\s*:\s*[*_]*\s*/i
const AFTER = /^\s*[*_-]*\s*(?:after|new)\s*[*_]*\s*:\s*[*_]*\s*/i

function readRewrites(lines: string[]): Rewrite[] {
  const out: Rewrite[] = []
  let cur: Rewrite | null = null
  let inFence = false
  let fence: string[] = []
  for (const line of lines) {
    if (FENCE.test(line)) {
      if (inFence && cur) cur.after = fence.join(' ').trim()
      inFence = !inFence
      fence = []
      continue
    }
    if (inFence) {
      fence.push(line.trim())
      continue
    }
    if (BEFORE.test(line)) {
      cur = { before: line.replace(BEFORE, '').trim(), after: '', ask: '' }
      out.push(cur)
    } else if (cur && AFTER.test(line)) {
      cur.after = line.replace(AFTER, '').trim()
    } else if (cur && line.trim() !== '') {
      const text = line.trim()
      if (cur.after === '') cur.before = `${cur.before} ${text}`.trim()
      else cur.ask = `${cur.ask} ${text}`.trim()
    }
  }
  return out.filter((r) => r.before !== '' && r.after !== '')
}

export function readAnswer(raw: string): Answer {
  const lines = raw.replace(/\r\n?/g, '\n').split('\n')
  const sections = new Map<PartId, string[]>()
  let current: PartId | null = null
  let inFence = false
  for (const line of lines) {
    if (FENCE.test(line)) inFence = !inFence
    const id = inFence ? null : headingId(line)
    if (id && !sections.has(id)) {
      current = id
      sections.set(id, [])
      continue
    }
    if (current) sections.get(current)!.push(line)
  }

  const parts: Partial<Record<PartId, string>> = {}
  let rewrites: Rewrite[] = []
  for (const [id, body] of sections) {
    if (id === 'rewrites') {
      rewrites = readRewrites(body)
      if (rewrites.length > 0) parts.rewrites = rewrites.map((r) => r.after).join('\n')
      continue
    }
    const text = pasteText(body)
    if (text !== '') parts[id] = text
  }
  const found = PASTE_PARTS.filter((id) => parts[id] !== undefined).length
  return { parts, rewrites, found }
}
