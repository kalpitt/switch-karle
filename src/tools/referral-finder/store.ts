/**
 * The referral finder's saved draft: what the person searched for and the
 * people they listed. One key, on this device only (PRIVACY.md, "Storage").
 * The erase control and the backup sweep every `switchkarle.*` key by prefix,
 * so this key is covered by both without being listed anywhere.
 */
import { readJson, writeJson } from '../../lib/storage'
import type { Tie } from './messages'

export const STORAGE_KEY = 'switchkarle.referral.v1' as const

export type Status = 'not-asked' | 'asked' | 'referred' | 'declined'
export const STATUSES: readonly Status[] = ['not-asked', 'asked', 'referred', 'declined']

export interface Person {
  id: string
  name: string
  tie: Tie
  status: Status
  note: string
}

export interface Draft {
  company: string
  role: string
  college: string
  pastCompany: string
  job: string
  people: Person[]
}

/** What the tool opens on: every field empty, no one listed (PRODUCT.md rule 1). */
export const EMPTY_DRAFT: Draft = { company: '', role: '', college: '', pastCompany: '', job: '', people: [] }

const TIE_SET = new Set<string>(['colleague', 'alumni', 'stranger'])
const STATUS_SET = new Set<string>(STATUSES)

/** A saved row from an older or hand-edited file: keep what is usable, drop the rest. */
function cleanPerson(raw: unknown): Person | null {
  if (typeof raw !== 'object' || raw === null) return null
  const p = raw as Record<string, unknown>
  if (typeof p.id !== 'string' || typeof p.name !== 'string' || !p.name.trim()) return null
  return {
    id: p.id,
    name: p.name,
    tie: typeof p.tie === 'string' && TIE_SET.has(p.tie) ? (p.tie as Tie) : 'stranger',
    status: typeof p.status === 'string' && STATUS_SET.has(p.status) ? (p.status as Status) : 'not-asked',
    note: typeof p.note === 'string' ? p.note : '',
  }
}

/** The boot read. A missing key arms storage's boot-echo skip, so echoing this back writes nothing. */
export function loadDraft(): Draft {
  const saved = readJson<Draft>(STORAGE_KEY, EMPTY_DRAFT)
  const text = (v: unknown) => (typeof v === 'string' ? v : '')
  return {
    company: text(saved.company),
    role: text(saved.role),
    college: text(saved.college),
    pastCompany: text(saved.pastCompany),
    job: text(saved.job),
    people: (Array.isArray(saved.people) ? saved.people : []).map(cleanPerson).filter((p): p is Person => p !== null),
  }
}

export function saveDraft(draft: Draft): boolean {
  return writeJson(STORAGE_KEY, draft)
}

/** Adds a person to the end of the list. A blank name adds nothing. */
export function addPerson(draft: Draft, person: Omit<Person, 'id'>, id: string): Draft {
  const name = person.name.trim()
  if (!name) return draft
  return { ...draft, people: [...draft.people, { ...person, name, note: person.note.trim(), id }] }
}

export function updatePerson(draft: Draft, id: string, patch: Partial<Omit<Person, 'id'>>): Draft {
  return { ...draft, people: draft.people.map((p) => (p.id === id ? { ...p, ...patch } : p)) }
}

export function removePerson(draft: Draft, id: string): Draft {
  return { ...draft, people: draft.people.filter((p) => p.id !== id) }
}
