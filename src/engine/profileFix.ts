/**
 * The profile fixer's pure half (decided 2026-11-26; own-AI mode 2026-12-03).
 * `cleanResume` takes contact and personal details out of a resume before the
 * page builds a prompt from it, and says what it took out. The page sends
 * nothing: the person pastes the prompt into their own AI (PRIVACY.md).
 *
 * Returns ids and the person's own text. No English of ours lives here.
 */

export const RESUME_MIN_CHARS = 200
export const RESUME_MAX_CHARS = 12_000
export const ROLE_MAX_CHARS = 80
export const JOB_POST_MAX_CHARS = 6_000

export type RemovedKind = 'email' | 'phone' | 'link' | 'pan' | 'aadhaar' | 'dob' | 'address' | 'name' | 'personal'

export interface Removed {
  kind: RemovedKind
  count: number
}

export interface CleanResult {
  text: string
  removed: Removed[]
}

const LINE_RULES: { kind: RemovedKind; re: RegExp }[] = [
  // A labelled date of birth or address is a whole line of identity, not a fact
  // the rewrite needs. Removed line and all.
  { kind: 'dob', re: /^[^\S\n]*(?:d\.?\s?o\.?\s?b\.?|date of birth|born on)\b.*$/gim },
  { kind: 'address', re: /^[^\S\n]*(?:permanent |current |residential |home )?address\s*[:\-–].*$/gim },
  // A "Name:" line anywhere, not only at the top.
  { kind: 'name', re: /^[^\S\n]*(?:full |candidate'?s? )?name\s*[:\-–].*$/gim },
  // The personal-details block many Indian resumes carry: family, marital status,
  // gender, nationality, religion, caste. None of it helps a rewrite.
  {
    kind: 'personal',
    re: /^[^\S\n]*(?:father'?s?|mother'?s?|husband'?s?|wife'?s?|spouse'?s?|guardian'?s?)(?:\s+name)?\s*[:\-–].*$|^[^\S\n]*(?:marital status|gender|sex|nationality|religion|caste|category)\s*[:\-–].*$/gim,
  },
  // A declaration names and signs the person; the rewrite never needs it.
  { kind: 'personal', re: /^[^\S\n]*(?:declaration\b.*|i,?\s.*hereby declare.*|place\s*[:\-–].*|date\s*[:\-–]\s*$)$/gim },
]

const INLINE_RULES: { kind: RemovedKind; re: RegExp }[] = [
  { kind: 'email', re: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  // Links first, so a phone-like run inside a URL is not counted twice.
  {
    kind: 'link',
    re: /\b(?:https?:\/\/|www\.)\S+|\b(?:linkedin\.com|github\.com|naukri\.com|behance\.net|gitlab\.com)\/\S*/gi,
  },
  { kind: 'pan', re: /\b[A-Z]{5}\d{4}[A-Z]\b/g },
  { kind: 'aadhaar', re: /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  // Indian mobiles with or without +91 / 0, spaced or dashed: +91 98765 43210,
  // 098765-43210, (+91) 9876543210, 98765 43210.
  // PDF text often leaves two or three spaces between the groups: "98260  14573".
  { kind: 'phone', re: /(?<!\d)(?:\(?\+?91\)?[^\S\n]*-?[^\S\n]*|0)?[6-9]\d{4}[^\S\n]{0,3}-?[^\S\n]{0,3}\d{5}(?!\d)/g },
]

/** Words that open a resume but are not a person's name. */
const NOT_A_NAME =
  /\b(?:resume|résumé|curriculum|vitae|cv|profile|summary|objective|experience|education|skills|contact|professional|career|details)\b/i

/**
 * The first non-empty line, when it reads like a name: two to four words,
 * letters and dots only, no digits, short. Most Indian resumes open with the
 * name, and the rewrite never needs it.
 */
function nameLineIndex(lines: string[]): number {
  const i = lines.findIndex((l) => l.trim() !== '')
  if (i === -1) return -1
  const line = lines[i]!.trim()
  if (line.length > 40 || NOT_A_NAME.test(line)) return -1
  const words = line.split(/\s+/)
  if (words.length < 2 || words.length > 4) return -1
  // Names are written capitalised (or in capitals); "Notes on work" is not one.
  return words.every((w) => /^\p{Lu}[\p{L}.'-]*$/u.test(w)) ? i : -1
}

const CONTACT_BLOCK_LINES = 8
const PIN_CODE = /(?<![\d,.])[1-9]\d{2}[^\S\n]?\d{3}(?![\d,.])/
const STREET_WORD =
  /\b(?:road|rd|marg|nagar|colony|sector|phase|plot|flat|street|lane|apartments?|apts?|society|layout|enclave|vihar|chowk|tehsil|taluka|district|dist)\b/i

function looksLikeAddress(line: string): boolean {
  // Ten-digit phones are not PINs; take them out of the way first.
  const bare = line.replace(INLINE_RULES.find((r) => r.kind === 'phone')!.re, ' ')
  return PIN_CODE.test(bare) || (STREET_WORD.test(bare) && bare.includes(','))
}

export function cleanResume(raw: string): CleanResult {
  const counts = new Map<RemovedKind, number>()
  const bump = (kind: RemovedKind, n: number) => {
    if (n > 0) counts.set(kind, (counts.get(kind) ?? 0) + n)
  }

  let text = raw.replace(/\r\n?/g, '\n')
  const lines = text.split('\n')
  const nameAt = nameLineIndex(lines)
  if (nameAt !== -1) {
    const name = lines[nameAt]!.trim()
    lines.splice(nameAt, 1)
    bump('name', 1)
    text = lines.join('\n')
    // The same name again later: a signature "(Ravi Kumar Sharma)" or "I, Ravi Kumar
    // Sharma, hereby declare". Any spacing, any case.
    const escaped = name.split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+')
    const again = new RegExp(`(?<![\\p{L}])${escaped}(?![\\p{L}])`, 'giu')
    text = text.replace(again, ' ')
  }

  // An address with no label sits in the contact block at the top: a line there
  // with a PIN code, or with a street word and a comma, is an address.
  {
    const all = text.split('\n')
    let seen = 0
    for (let i = 0; i < all.length && seen < CONTACT_BLOCK_LINES; i++) {
      if (all[i]!.trim() === '') continue
      // The contact block ends where the work starts: a bullet or a year.
      if (/^\s*[-•*▪●]/.test(all[i]!) || /\b(?:19|20)\d{2}\b/.test(all[i]!)) break
      seen++
      if (looksLikeAddress(all[i]!)) {
        all[i] = ''
        bump('address', 1)
      }
    }
    text = all.join('\n')
  }

  for (const rule of LINE_RULES) {
    bump(rule.kind, text.match(rule.re)?.length ?? 0)
    text = text.replace(rule.re, '')
  }
  for (const rule of INLINE_RULES) {
    bump(rule.kind, text.match(rule.re)?.length ?? 0)
    text = text.replace(rule.re, ' ')
  }

  // Tidy what the removals left: separators with nothing between them, runs of
  // spaces, and more than one blank line in a row.
  text = text
    .split('\n')
    .map((l) =>
      l
        .replace(/[^\S\n]+/g, ' ')
        .replace(/^(?:\s*[|•·,;:/-]\s*)+|(?:\s*[|•·,;:/-]\s*)+$/g, '')
        .trim(),
    )
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  const order: RemovedKind[] = ['name', 'phone', 'email', 'link', 'address', 'dob', 'personal', 'pan', 'aadhaar']
  const removed = order.filter((k) => counts.has(k)).map((kind) => ({ kind, count: counts.get(kind)! }))
  return { text, removed }
}

/**
 * A job post is not the visitor's data, so only the inline rules run on it: an
 * email, phone or link a recruiter left in. The name and line rules would delete
 * its title ("Talent Acquisition Specialist" reads like a name).
 */
export function cleanJobPost(raw: string): string {
  let text = raw.replace(/\r\n?/g, '\n')
  for (const rule of INLINE_RULES) text = text.replace(rule.re, ' ')
  return text.replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
}

export type ResumeProblem = 'empty' | 'tooShort' | 'tooLong'

/** Checked on the cleaned text, which is what goes into the prompt. */
export function resumeProblem(cleaned: string): ResumeProblem | null {
  const n = cleaned.trim().length
  if (n === 0) return 'empty'
  if (n < RESUME_MIN_CHARS) return 'tooShort'
  if (n > RESUME_MAX_CHARS) return 'tooLong'
  return null
}
