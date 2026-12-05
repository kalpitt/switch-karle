/**
 * The resume file the profile fixer makes on the phone (option C, decided
 * 2026-12-05). The person's own AI writes the whole resume with [Name], [Phone]
 * and [Email] left blank, because it never saw them; the person types them on
 * our page, this fills them in, and the page prints the result to PDF. Nothing
 * is sent or saved.
 *
 * Takes the AI's markdown-ish text and returns blocks to lay out. Returns the
 * person's own text and ids only.
 */

export interface Details {
  name: string
  phone: string
  email: string
  city: string
}

export type BlockKind = 'name' | 'contact' | 'heading' | 'role' | 'item' | 'text' | 'gap'

export interface Block {
  kind: BlockKind
  text: string
}

export interface ResumeDoc {
  blocks: Block[]
  /** Square-bracket blanks still in the text, such as "[LinkedIn URL]". */
  blanks: string[]
}

const PLACEHOLDERS: [keyof Details, RegExp][] = [
  ['name', /\[(?:your\s+)?(?:full\s+)?name\]/gi],
  ['phone', /\[(?:your\s+)?(?:phone|mobile)(?:\s+number)?\]/gi],
  ['email', /\[(?:your\s+)?e-?mail(?:\s+address)?(?:\s+id)?\]/gi],
  ['city', /\[(?:your\s+)?(?:city|location)\]/gi],
]

/** Markdown the AI may add, taken off so the PDF shows plain text. */
function plain(s: string): string {
  return s
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/__(.+?)__/g, '$1')
    .replace(/(^|[\s(])\*(?!\s)(.+?)\*(?=[\s).,;:]|$)/g, '$1$2')
    .replace(/`([^`]+)`/g, '$1')
    .trim()
}

export function buildResume(raw: string, details: Details): ResumeDoc {
  let text = raw.replace(/\r\n?/g, '\n')
  for (const [key, re] of PLACEHOLDERS) {
    const value = details[key].trim()
    if (value) text = text.replace(re, value)
  }
  // An empty city line ("[City]" with nothing typed) is dropped rather than left blank.
  if (!details.city.trim()) text = text.replace(PLACEHOLDERS[3]![1], '').replace(/[ \t]*[|•·,][ \t]*(?=\n|$)/g, '')

  const lines = text
    .split('\n')
    .map((l) => l.trimEnd())
    // Fences and rules are layout from the chat, not resume content.
    .filter((l) => !/^\s*(?:```|~~~|---+|\*\*\*+|___+)\s*$/.test(l))
  // Drop a chat preamble or sign-off around the resume: lines before the first
  // heading or the name, when they read like the AI talking.
  const chatty = /^(?:here(?:'s| is)|sure|certainly|below is|i (?:have|kept|used)|let me know|want me to|would you like|if you|shall i)/i

  const blocks: Block[] = []
  let sawName = false
  for (const line of lines) {
    const t = line.trim()
    if (t === '') {
      if (blocks.length > 0 && blocks[blocks.length - 1]!.kind !== 'gap') blocks.push({ kind: 'gap', text: '' })
      continue
    }
    if (!sawName && chatty.test(plain(t.replace(/^#+\s*/, '')))) continue
    const heading = /^#{1,6}\s+(.*)$/.exec(t)
    // The first line is the name when it is a heading or short, with no digits or @.
    if (!sawName) {
      sawName = true
      const first = plain(heading ? heading[1]! : t)
      if (heading || (first.length <= 40 && !/[\d@|]/.test(first))) {
        blocks.push({ kind: 'name', text: first })
        continue
      }
    }
    if (heading) {
      blocks.push({ kind: 'heading', text: plain(heading[1]!) })
      continue
    }
    const item = /^(?:[-*•▪●]|\d{1,2}[.)])\s+(.*)$/.exec(t)
    if (item) {
      blocks.push({ kind: 'item', text: plain(item[1]!) })
      continue
    }
    const p = plain(t)
    // A short line all in capitals, or wholly bold, is a section heading.
    if ((/^[A-Z][A-Z &/-]{2,40}$/.test(p) || /^\*\*[^*]+\*\*:?$/.test(t)) && p.length <= 40) {
      blocks.push({ kind: 'heading', text: p.replace(/:$/, '') })
      continue
    }
    // The line right under the name is the contact line.
    const last = blocks[blocks.length - 1]
    if (last?.kind === 'name') {
      blocks.push({ kind: 'contact', text: p })
      continue
    }
    // A line that opens in bold ("**QA Engineer**, Acme (2021 - 2024)") is a job's title line.
    blocks.push({ kind: /^\*\*[^*]+\*\*/.test(t) ? 'role' : 'text', text: p })
  }
  // A sign-off after the resume ("Want me to tailor it…?") goes too.
  for (;;) {
    const last = blocks[blocks.length - 1]
    if (last && (last.kind === 'gap' || (last.kind === 'text' && chatty.test(last.text)))) blocks.pop()
    else break
  }

  const blanks = [...new Set(blocks.flatMap((b) => b.text.match(/\[[^\]\n]{2,40}\]/g) ?? []))]
  return { blocks, blanks }
}
