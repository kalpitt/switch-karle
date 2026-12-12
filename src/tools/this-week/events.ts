import { REMINDER_WEEKS, THIS_WEEK } from '../../data/thisWeek'
import { mondayOnOrAfter } from '../../engine/week'
import type { IcsEvent } from '../../lib/ics'
import type { Lang } from '../../i18n'

/** `t` from the i18n context. Titles reach `ics.ts` already translated. */
export type Translate = (key: string, vars?: Record<string, string | number>) => string

/**
 * The one event in `this-week.ics`: all day, every Monday, `REMINDER_WEEKS`
 * times, starting the first Monday on or after `today`. Pure. Its title names
 * no company and no number, because the file may land in a work calendar.
 */
export function thisWeekIcsEvent(today: string, t: Translate): IcsEvent {
  return {
    uid: THIS_WEEK,
    date: mondayOnOrAfter(today),
    title: t('this-week.ics.title'),
    description: t('this-week.ics.note'),
    weeklyCount: REMINDER_WEEKS,
  }
}

/**
 * The link in the event, to this page in the language the file was made in.
 * Built from `SITE` and `BASE`, never typed, as `planSiteUrl` is.
 */
export function thisWeekSiteUrl(lang: Lang): string {
  const site = (import.meta.env.SITE as string | undefined) ?? ''
  const origin = site !== '' ? site : typeof window === 'undefined' ? '' : window.location.origin
  const base = import.meta.env.BASE_URL || '/'
  return `${origin.replace(/\/$/, '')}${base.endsWith('/') ? base : `${base}/`}${lang === 'hi' ? 'hi/' : ''}${THIS_WEEK}/`
}
