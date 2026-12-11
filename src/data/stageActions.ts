/**
 * Maps each job application tracker stage to the relevant tool slugs.
 *
 * Each card renders doorways to these tools so the tracker acts as the spine
 * of the switch, opening into the right calculator or document at each moment.
 * A link's text is the tool's name unless `tracker.doorway.<stage>.<slug>`
 * gives it a label for that moment ("No reply yet? Fix your profile").
 */
import type { Stage } from '../tracker/types'

export const STAGE_ACTIONS: Record<Stage, readonly string[]> = {
  // Applying rebuild (Kalpit, 2026-12-11): a referral before applying, the
  // profile fixer when an application gets no reply, interview prep (opened
  // with the card's company and role) once interviews start.
  researching: ['referral-finder', 'expected-ctc'],
  applied: ['fix-my-profile', 'recruiter-followup'],
  interviewing: ['interview-prep', 'expected-ctc'],
  offer: ['decoder', 'offer-comparison', 'counter-offer'],
  decided: ['resignation-letter', 'notice-buyout'],
} as const
