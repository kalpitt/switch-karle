/**
 * The referral messages: template text from the dictionaries, filled with what
 * the person typed. No AI call and no prompt (PRODUCT.md, 2026-12-03: a message
 * that can be written from a template is handed over finished). A blank stays
 * as a visible [bracket] for the person to fill after copying.
 */

/** How the person knows the one they are asking. */
export type Tie = 'colleague' | 'alumni' | 'stranger'
export const TIES: readonly Tie[] = ['colleague', 'alumni', 'stranger']

/**
 * LinkedIn's limit for the note on a connection request: "Each message can be
 * up to 200 characters." LinkedIn Help, "Personalize invitations to connect"
 * (linkedin.com/help/linkedin/answer/a563153), read 2026-12-11.
 */
export const NOTE_LIMIT = 200

export interface MessageFields {
  company: string
  role: string
  /** The person being asked. */
  name: string
  /** The past company (ex-colleague) or the college (alumni) both share. */
  shared: string
  /** Job link or job ID. */
  job: string
}

type T = (key: string, vars?: Record<string, string | number>) => string

/** The finished message for `tie`, in the dictionary `t` reads from. */
export function buildMessage(t: T, tie: Tie, f: MessageFields): string {
  const company = f.company.trim() || t('referral-finder.ph.company')
  const role = f.role.trim()
  const name = f.name.trim() || t('referral-finder.ph.name')
  if (tie === 'stranger') {
    return role
      ? t('referral-finder.msg.stranger.role', { name, role, company })
      : t('referral-finder.msg.stranger.any', { name, company })
  }
  const shared = f.shared.trim() || t(`referral-finder.ph.shared.${tie}`)
  const job = f.job.trim() || t('referral-finder.ph.job')
  const applying = role ? t('referral-finder.msg.applying.role', { role }) : t('referral-finder.msg.applying.any')
  return t(`referral-finder.msg.${tie}`, { name, company, shared, job, applying })
}

/**
 * Characters, counted by code point so an emoji counts once, not twice. An
 * estimate of LinkedIn's own count: its note box is the final word.
 */
export function noteLength(text: string): number {
  return [...text].length
}

/** True when a stranger note fits LinkedIn's connection-note limit. */
export function fitsNote(text: string): boolean {
  return noteLength(text) <= NOTE_LIMIT
}
