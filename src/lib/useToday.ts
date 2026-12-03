import { useSyncExternalStore } from 'react'
import { todayIso } from './today'

declare const __BUILD_DAY__: string | undefined

/**
 * The day the HTML was built (astro.config.mjs defines `__BUILD_DAY__` as one
 * string for both the server render and the client bundle). A first render
 * that reads today's date must use this, or a page opened on any later day
 * renders different text from its HTML and React throws a hydration error
 * (#418). The daily production smoke test caught it on every day but deploy
 * day. Tests and other non-Vite runs fall back to the real day.
 */
export const BUILD_DAY: string = typeof __BUILD_DAY__ === 'string' ? __BUILD_DAY__ : todayIso()

const noop = () => () => {}

/**
 * Today's local date for render code: the build day on the server and while
 * React hydrates, the real day straight after. Use it for any date that shows
 * on first paint; event handlers can keep calling `todayIso()`.
 */
export function useToday(): string {
  return useSyncExternalStore(noop, todayIso, () => BUILD_DAY)
}
