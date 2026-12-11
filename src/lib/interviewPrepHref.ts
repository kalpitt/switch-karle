import type { Lang } from '../i18n'
import type { Application } from '../tracker/types'
import { withLang } from './langPath'

/** The interview prep page's slug. */
export const INTERVIEW_PREP = 'interview-prep' as const

/**
 * The one query parameter interview prep reads: a tracker card's id. The id is
 * a random UUID from `addApplication`, so it says nothing about the person.
 * Company and role are read from the tracker store on this device, never put
 * in the URL (PRODUCT.md: no personal data in a URL).
 */
export const CARD_PARAM = 'card' as const

/** A card id as the tracker makes it: letters, digits and dashes, nothing that could carry text. */
const CARD_ID = /^[A-Za-z0-9-]{1,64}$/

/** Link from a tracker card to interview prep, prefilled from that card. */
export function interviewPrepHref(cardId: string, lang: Lang = 'en'): string {
  const page = withLang(lang, INTERVIEW_PREP)
  return CARD_ID.test(cardId) ? `${page}?${CARD_PARAM}=${encodeURIComponent(cardId)}` : page
}

/** The card id in a query string, or null when there is none or it is not shaped like an id. */
export function cardIdFrom(search: string): string | null {
  const id = new URLSearchParams(search).get(CARD_PARAM)
  return id && CARD_ID.test(id) ? id : null
}

/** The tracker card a link named, if it is still on this device's board. */
export function cardFor(list: readonly Application[], search: string): Application | undefined {
  const id = cardIdFrom(search)
  return id ? list.find((a) => a.id === id) : undefined
}
