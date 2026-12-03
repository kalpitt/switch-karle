/**
 * Joining a new job: the short "do these this week" list (round 6, 2026-12-02).
 *
 * Pure: returns ids only, never English and never a date. Every step restates a
 * fact the PF guide or the background-check page already gives; the UI maps the
 * ids to those strings. No clock read: "today" is a tag, not a comparison.
 */
/**
 * EPFO's time limits for a claim complete in all respects: settled within 30
 * days of receipt, and any deficiency told to the member within 20 days.
 * VERIFIED: 2026-12-03 | Source: https://www.epfo.gov.in/employees-provident-funds-scheme/
 * EPF Scheme, 1952, para 72, last sub-paragraph (72(7) in the gazetted Scheme; EPFO's
 * web copy, updated 1 Dec 2026, omits sub-paragraph numbers). The same sub-paragraph's
 * penalty sentence says 20 days; the site states the 30-day settlement line as written.
 */
export const EPF_CLAIM_SETTLE_DAYS = 30
export const EPF_CLAIM_DEFICIENCY_DAYS = 20

export type PfExitAnswer = 'yes' | 'no' | 'unsure'

export interface JoiningInput {
  /** Has the old employer marked your PF date of exit? */
  pfExitMarked: PfExitAnswer
  /** Do you have your relieving letter? */
  relievingInHand: boolean
}

export type JoiningStepId = 'mail-old-hr' | 'link-kyc' | 'scans' | 'uan-day-1' | 'form13'
export type JoiningWhen = 'today' | 'before-join' | 'day-1' | 'after-join'
export type JoiningMailAsk = 'doe' | 'relieving'

export interface JoiningStep {
  id: JoiningStepId
  when: JoiningWhen
}

export interface JoiningPlan {
  /** The numbered steps, in order. At most five (PRODUCT rule 9 exception, 2026-12-02). */
  steps: JoiningStep[]
  /** What the email to old HR asks for, in this order; empty means no email. */
  mailAsks: JoiningMailAsk[]
  /** Show the "if old HR is slow" line under the list: true iff there is an email. */
  ifSlow: boolean
}

export function joiningChecklist(input: JoiningInput): JoiningPlan {
  const mailAsks: JoiningMailAsk[] = []
  if (input.pfExitMarked !== 'yes') mailAsks.push('doe')
  if (!input.relievingInHand) mailAsks.push('relieving')

  const steps: JoiningStep[] = []
  if (mailAsks.length > 0) steps.push({ id: 'mail-old-hr', when: 'today' })
  steps.push(
    { id: 'link-kyc', when: 'today' },
    { id: 'scans', when: 'before-join' },
    { id: 'uan-day-1', when: 'day-1' },
    { id: 'form13', when: 'after-join' },
  )
  return { steps, mailAsks, ifSlow: mailAsks.length > 0 }
}
