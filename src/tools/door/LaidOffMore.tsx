import { useState } from 'react'
import { useLang, useT } from '../../i18n'
import { Card, CopyButton, MoneyField, ResultHero } from '../../components/ui'
import { runway, type RunwayResult } from '../../engine/runway'
import { toolHref } from '../../lib/toolHref'

/**
 * What the laid-off page adds under its tools (Kalpit, 2026-12-11: stay the
 * guide, more on this page). Three things for the weeks after a layoff: how
 * long savings last, saying you can join now, and what to answer when an
 * interviewer asks why you left. Nothing here is saved: the two figures live
 * in memory for this visit only.
 */
export function LaidOffMore() {
  return (
    <div data-laid-off-more className="mt-10 space-y-10">
      <Runway />
      <ImmediateJoiner />
      <WhyYouLeft />
    </div>
  )
}

const H2 = 'font-display text-[20px] font-bold leading-snug tracking-[-0.01em] text-ink'
const LINK = 'inline-flex min-h-[44px] items-center font-semibold text-saffron-strong underline underline-offset-4'

/**
 * The leaving step reuses the check for someone thinking of resigning before
 * an offer (2026-12-17). Its heading, opening line and verdicts are its own:
 * a layoff's settlement and layoff pay do not apply, and notice is still paid.
 */
export type RunwayVariant = 'laid-off' | 'leaving'
const OWN_COPY = new Set(['title', 'why', 'none', 'verdict.ok', 'verdict.underMonth'])
const runwayKey = (variant: RunwayVariant, part: string) =>
  `${variant === 'leaving' && OWN_COPY.has(part) ? 'leaving' : 'laid-off'}.runway.${part}`

/** Savings ÷ monthly fixed costs. Opens empty (PRODUCT rule 1); both figures are known by heart (rule 2). */
export function Runway({ variant = 'laid-off' }: { variant?: RunwayVariant }) {
  const t = useT()
  const k = (part: string) => runwayKey(variant, part)
  const [savings, setSavings] = useState(0)
  const [costs, setCosts] = useState(0)
  /** A typed 0 is an answer; an untouched box is not. MoneyField reads both as 0. */
  const [savingsTyped, setSavingsTyped] = useState(false)

  // The form sits above the answer at every width, so no `useAsking` here.
  const waiting = !savingsTyped || !(costs > 0)
  const result = runway(savings, costs)

  return (
    <section data-runway={variant} aria-labelledby="runway-title" className="space-y-4">
      <div>
        <h2 id="runway-title" className={H2}>
          {t(k('title'))}
        </h2>
        <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{t(k('why'))}</p>
      </div>
      <Card className="space-y-3">
        <MoneyField
          label={t('laid-off.runway.savings')}
          hint={t('laid-off.runway.savingsHint')}
          placeholder={t('ui.money.placeholder')}
          value={savings}
          onChange={(v) => {
            setSavings(v)
            setSavingsTyped(true)
          }}
          // An emptied box is no answer. Text that does not parse ("₹" alone) leaves the flag as it was.
          onEmpty={(empty) => {
            if (empty) setSavingsTyped(false)
          }}
        />
        <MoneyField
          label={t('laid-off.runway.costs')}
          hint={t('laid-off.runway.costsHint')}
          placeholder={t('ui.money.placeholderMonthly')}
          value={costs}
          onChange={setCosts}
        />
      </Card>
      <RunwayAnswer result={result} waiting={waiting} variant={variant} />
    </section>
  )
}

function RunwayAnswer({ result, waiting, variant }: { result: RunwayResult; waiting: boolean; variant: RunwayVariant }) {
  const t = useT()
  const k = (part: string) => runwayKey(variant, part)
  const label = t('laid-off.runway.label')
  if (waiting) return <ResultHero label={label} waiting={t('laid-off.runway.waiting')} />
  if (result.status === 'invalid' || result.status === 'too-large' || result.status === 'no-costs') {
    return <ResultHero label={label} verdict={t('laid-off.runway.check')} tone="amber" />
  }
  if (result.status === 'no-savings') {
    return <ResultHero label={label} verdict={t(k('none'))} tone="alarm" />
  }
  const value =
    result.status === 'long' ? t('laid-off.runway.long') : spell(t, result.months, result.days)
  const verdict =
    result.status === 'long'
      ? t('laid-off.runway.verdict.long')
      : result.months === 0
        ? t(k('verdict.underMonth'))
        : t(k('verdict.ok'))
  return (
    <ResultHero
      label={label}
      value={value}
      verdict={verdict}
      tone={result.status === 'long' ? 'leaf' : result.months === 0 ? 'alarm' : 'amber'}
    >
      <p className="text-[13px] leading-relaxed text-ink-soft">{t('laid-off.runway.how')}</p>
    </ResultHero>
  )
}

/** "4 months 15 days", "25 days", "5 months", or "less than a day". */
function spell(t: ReturnType<typeof useT>, months: number, days: number): string {
  if (months === 0 && days === 0) return t('laid-off.runway.underDay')
  const parts: string[] = []
  if (months > 0) parts.push(months === 1 ? t('laid-off.runway.oneMonth') : t('laid-off.runway.months', { n: months.toLocaleString('en-IN') }))
  if (days > 0) parts.push(days === 1 ? t('laid-off.runway.oneDay') : t('laid-off.runway.days', { n: String(days) }))
  return parts.join(' ')
}

/**
 * Being free to start now is worth saying (foundit Insights Tracker, Feb 2026
 * Hiring Trends, India, read 2026-12-11: pages 3 and 15 of the PDF). The figures
 * are the tracker's, quoted with its name and date; the wording is ours.
 */
const FOUNDIT_FEB_2026 =
  'https://www.foundit.in/career-advice/wp-content/uploads/2026/03/foundit-Insights-Tracker-Feb26-Trends.pdf'

function ImmediateJoiner() {
  const t = useT()
  const { lang } = useLang()
  const line = t('laid-off.join.line')
  return (
    <section data-immediate-joiner aria-labelledby="join-title" className="space-y-4">
      <div>
        <h2 id="join-title" className={H2}>
          {t('laid-off.join.title')}
        </h2>
        <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{t('laid-off.join.why')}</p>
        <p data-join-source className="mt-2 text-[13px] leading-relaxed text-ink-soft">
          {t('laid-off.join.fact')}{' '}
          <a href={FOUNDIT_FEB_2026} rel="noopener noreferrer" className="underline underline-offset-2">
            {t('laid-off.join.source')}
          </a>
        </p>
      </div>
      <Card className="space-y-3">
        <p className="text-[14px] font-semibold text-ink">{t('laid-off.join.lineLabel')}</p>
        <p data-join-line className="rounded-xl bg-paper px-3.5 py-3 text-[15px] leading-relaxed text-ink">
          {line}
        </p>
        <CopyButton text={line} label={t('ui.copy')} copiedLabel={t('ui.copied')} />
        <ul className="list-disc space-y-1 pl-5 pt-1 text-[14px] leading-relaxed text-ink-soft">
          <li>{t('laid-off.join.naukri')}</li>
          <li>{t('laid-off.join.linkedin')}</li>
          <li>{t('laid-off.join.asked')}</li>
        </ul>
      </Card>
      <a href={toolHref(lang, 'fix-my-profile')} data-laid-off-link="fix-my-profile" className={LINK}>
        {t('laid-off.join.fixer')}
      </a>
      <div>
        <a href={toolHref(lang, 'this-week')} data-laid-off-link="this-week" className={LINK}>
          {t('laid-off.thisWeek')}
        </a>
      </div>
    </section>
  )
}

function WhyYouLeft() {
  const t = useT()
  const { lang } = useLang()
  return (
    <section data-why-you-left aria-labelledby="why-title" className="space-y-2">
      <h2 id="why-title" className={H2}>
        {t('laid-off.why.title')}
      </h2>
      <p className="text-[15px] leading-relaxed text-ink-soft">{t('laid-off.why.body')}</p>
      <a href={toolHref(lang, 'layoff-reason')} data-laid-off-link="layoff-reason" className={LINK}>
        {t('laid-off.why.cta')}
      </a>
    </section>
  )
}
