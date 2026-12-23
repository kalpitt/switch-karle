import type { OfferInput } from '../engine/types'
import { isBootEchoWrite, noteBootRead } from '../lib/storage'

export const DECODER_STORAGE_KEY = 'switchkarle.decoder.v1'
export const HANDOFF_STORAGE_KEY = 'switchkarle.handoff.v1'

export interface HandoffPayload {
  /** Tool slug this payload is for. Only that tool may consume it. */
  to: string
  /** Epoch ms. A handoff is meant to survive one navigation, nothing longer. */
  at: number
  ctcAnnual?: number
  noticePeriodDays?: number
}

const HANDOFF_TTL_MS = 5 * 60 * 1000

export const DEFAULT_OFFER: OfferInput = {
  ctcAnnual: 2_400_000,
  variableAnnual: 240_000,
  basicPercent: 40,
  hraPercentOfBasic: 50,
  employerPfInCtc: true,
  gratuityInCtc: false,
  pfOnFullBasic: true,
  noticePeriodDays: 60,
  state: 'KA',
}

/**
 * What the Decoder opens on when nothing is saved (PRODUCT rule 1, 2026-12-03):
 * the visitor's CTC and variable pay empty, the stated assumptions (basic share,
 * PF, state) at their defaults. Not a sample: no answer is shown for it.
 */
export const BLANK_OFFER: OfferInput = { ...DEFAULT_OFFER, ctcAnnual: 0, variableAnnual: 0 }

/**
 * The saved offer's structure (basic %, HRA, PF, state) applied to another CTC.
 * Its bonus, ESOP value and joining bonus belong to that offer's CTC alone: a counter-offer
 * or any other figure typed beside it keeps none of them. Taking the saved offer's ₹4L
 * bonus off a ₹20L counter read the counter ₹24,191 a month short (2026-12-24).
 */
export function offerAtCtc(template: OfferInput, ctcAnnual: number): OfferInput {
  if (ctcAnnual === template.ctcAnnual) return template
  return { ...template, ctcAnnual, variableAnnual: 0, esop: undefined, joiningBonus: undefined }
}

/** True when the visitor has saved an offer in the Decoder. Reads only; arms nothing. */
export function hasSavedOffer(): boolean {
  try {
    return localStorage.getItem(DECODER_STORAGE_KEY) != null
  } catch {
    return false
  }
}

export function writeHandoff(payload: HandoffPayload): void {
  try {
    localStorage.setItem(HANDOFF_STORAGE_KEY, JSON.stringify(payload))
  } catch {
    /* storage unavailable */
  }
}

export function consumeHandoff(to: string): HandoffPayload | null {
  try {
    const raw = localStorage.getItem(HANDOFF_STORAGE_KEY)
    if (!raw) return null
    const payload = JSON.parse(raw) as HandoffPayload
    if (typeof payload !== 'object' || payload === null) {
      localStorage.removeItem(HANDOFF_STORAGE_KEY)
      return null
    }
    if (payload.to !== to) {
      return null
    }
    localStorage.removeItem(HANDOFF_STORAGE_KEY)
    if (Date.now() - payload.at > HANDOFF_TTL_MS) {
      return null
    }
    return payload
  } catch {
    return null
  }
}

export function loadOffer(): OfferInput {
  try {
    const raw = localStorage.getItem(DECODER_STORAGE_KEY)
    if (raw) {
      const merged = { ...DEFAULT_OFFER, ...JSON.parse(raw) }
      noteBootRead(DECODER_STORAGE_KEY, true)
      return merged
    }
  } catch {
    /* corrupted storage → fall through to defaults */
  }
  noteBootRead(DECODER_STORAGE_KEY, false)
  return DEFAULT_OFFER
}

export function saveOffer(offer: OfferInput): void {
  try {
    // The decoder's boot effect reads this key, gets nothing back, and echoes
    // DEFAULT_OFFER into state; the save that follows is that echo, not
    // anything the user chose, and must not create the key. Do NOT compare
    // `offer` against DEFAULT_OFFER field by field to detect this — OfferInput
    // carries optional esop, joiningBonus, bond and `old` sections that
    // DEFAULT_OFFER does not declare, so a field-wise comparison would treat
    // an offer with only ESOP or bond details filled in as untouched and
    // silently stop persisting it. Track the boot echo by shape instead, with
    // the same helpers storage.ts uses.
    if (isBootEchoWrite(DECODER_STORAGE_KEY) && localStorage.getItem(DECODER_STORAGE_KEY) == null) return
    localStorage.setItem(DECODER_STORAGE_KEY, JSON.stringify(offer))
  } catch {
    /* storage unavailable — decoder just won't persist */
  }
}
