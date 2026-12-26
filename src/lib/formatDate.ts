/**
 * A short human date for a card or a panel: "14 Aug" (Hindi: "14 अग॰").
 */
export function formatDate(iso: string, lang = 'en'): string {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(localeFor(lang), { day: 'numeric', month: 'short' })
}

/** A day with its weekday, for a date someone acts on this week: "Fri, 25 Dec". */
export function formatWeekdayDate(iso: string, lang = 'en'): string {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(localeFor(lang), { weekday: 'short', day: 'numeric', month: 'short' })
}

/** The weekday alone: "Tue". */
export function formatWeekday(iso: string, lang = 'en'): string {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(localeFor(lang), { weekday: 'short' })
}

/** The locale the UI formats dates in. Hindi routes get Devanagari month names. */
function localeFor(lang: string): string {
  return lang === 'hi' ? 'hi-IN' : 'en-IN'
}

/**
 * A full date for a plan: "2 October 2026".
 *
 * The plan prints dates a user will type into a calendar and read back months
 * later, so the year is never dropped and the month is never abbreviated.
 * Month names come from `Intl`, not from a hardcoded English list, which is
 * what keeps the Hindi twin from printing English months in a Hindi sentence.
 */
export function formatLongDate(iso: string, lang = 'en'): string {
  const d = new Date(`${iso}T00:00:00`)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString(localeFor(lang), { day: 'numeric', month: 'long', year: 'numeric' })
}

/** A month on its own: "May". */
export function formatMonthName(month: number, lang = 'en'): string {
  if (!Number.isInteger(month) || month < 1 || month > 12) return String(month)
  return new Date(Date.UTC(2020, month - 1, 1)).toLocaleDateString(localeFor(lang), {
    month: 'long',
    timeZone: 'UTC',
  })
}

/**
 * A month with its year: "May 2027".
 *
 * The year is not decoration. Someone answering "May" in September 2026 means
 * May 2027, and without the year "waiting until June costs you nine months" is
 * arithmetic about a date that has already happened.
 */
export function formatMonthYear(month: number, year: number, lang = 'en'): string {
  return `${formatMonthName(month, lang)} ${year}`
}

/**
 * A span of two dates on one line: "20 Jul – 28 Sep 2026". The year is printed
 * once when both dates share it, and a span of one day prints as one date.
 */
export function formatDateRange(fromIso: string, toIso: string, lang = 'en'): string {
  const from = new Date(`${fromIso}T00:00:00`)
  const to = new Date(`${toIso}T00:00:00`)
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return `${fromIso} – ${toIso}`
  const withYear = { day: 'numeric', month: 'short', year: 'numeric' } as const
  const end = to.toLocaleDateString(localeFor(lang), withYear)
  if (fromIso === toIso) return end
  const start =
    from.getFullYear() === to.getFullYear()
      ? from.toLocaleDateString(localeFor(lang), { day: 'numeric', month: 'short' })
      : from.toLocaleDateString(localeFor(lang), withYear)
  return `${start} – ${end}`
}
