import { useEffect, useState } from 'react'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { Button, Card } from '../../components/ui'
import {
  REMINDER_WEEKS,
  THIS_WEEK,
  WEEKLY_ACTIONS,
  loadThisWeek,
  saveThisWeek,
  startRecord,
  weekView,
  withTick,
  type ThisWeek,
  type WeeklyAction,
  type WeeklyActionId,
} from '../../data/thisWeek'
import { nextWeekStart } from '../../engine/week'
import { downloadBlob } from '../../lib/downloadBlob'
import { formatLongDate } from '../../lib/formatDate'
import { THIS_WEEK_ICS_FILENAME, buildDatesIcs } from '../../lib/ics'
import { todayIso } from '../../lib/today'
import { toolHref } from '../../lib/toolHref'
import { useToday } from '../../lib/useToday'
import { useLang, useT, type Lang } from '../../i18n'
import { thisWeekIcsEvent, thisWeekSiteUrl } from './events'

export default function ThisWeekTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current={THIS_WEEK}>
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const { lang } = useLang()
  const today = useToday()
  // undefined until storage has been read after hydration: the server and the
  // first client render show only the list, which is the same either way.
  const [record, setRecord] = useState<ThisWeek | null | undefined>(undefined)
  const [downloaded, setDownloaded] = useState(false)

  useEffect(() => {
    setRecord(loadThisWeek())
  }, [])

  function start() {
    const next = startRecord(todayIso())
    saveThisWeek(next)
    setRecord(next)
  }

  function tick(id: WeeklyActionId, ticked: boolean) {
    // From the latest state, so two quick taps in one render both count.
    setRecord((current) => {
      if (current == null) return current
      const next = withTick(current, id, ticked, todayIso())
      saveThisWeek(next)
      return next
    })
  }

  function download() {
    const day = todayIso()
    const text = buildDatesIcs([thisWeekIcsEvent(day, t)], thisWeekSiteUrl(lang))
    downloadBlob(new Blob([text], { type: 'text/calendar;charset=utf-8' }), THIS_WEEK_ICS_FILENAME)
    setDownloaded(true)
  }

  const view = record != null ? weekView(record, today) : null
  const total = WEEKLY_ACTIONS.length
  const clears = formatLongDate(nextWeekStart(today), lang)

  return (
    <div data-tool={THIS_WEEK} className="mx-auto max-w-2xl space-y-4">
      {view != null && (
        <div data-week-status className="space-y-1">
          <h2 data-week-no={view.weekNo} className="text-[20px] font-bold leading-snug">
            {t('this-week.heading', { n: view.weekNo })}
          </h2>
          <p role="status" className="text-[15px] font-semibold leading-snug">
            {view.done === total ? t('this-week.allDone', { date: clears }) : t('this-week.done', { done: view.done, total })}
          </p>
          {view.done < total && <p className="text-[13px] text-ink-soft">{t('this-week.resets', { date: clears })}</p>}
        </div>
      )}

      <Card className="space-y-3">
        {view == null && (
          <div className="space-y-1">
            <h2 className="text-[15px] font-semibold">{t('this-week.preview.title')}</h2>
            <p className="text-[13px] leading-relaxed text-ink-soft">{t('this-week.preview.note')}</p>
          </div>
        )}
        <ul data-weekly-actions className="space-y-2">
          {WEEKLY_ACTIONS.map((a) => (
            <ActionRow
              key={a.id}
              a={a}
              lang={lang}
              t={t}
              ticked={view == null ? null : view.ticks[a.id] != null}
              onTick={tick}
            />
          ))}
        </ul>
        {record === null && (
          <div className="space-y-2 pt-1">
            <Button onClick={start} data-start>
              {t('this-week.start')}
            </Button>
            <p className="text-[13px] leading-relaxed text-ink-soft">{t('this-week.start.note')}</p>
          </div>
        )}
      </Card>

      {view != null && (
        <Card className="space-y-2">
          <h2 className="text-[15px] font-semibold">{t('this-week.cal.title')}</h2>
          <p className="text-[14px] leading-relaxed text-ink-soft">{t('this-week.cal.body', { weeks: REMINDER_WEEKS })}</p>
          <Button variant="secondary" onClick={download} data-calendar>
            {t('this-week.cal.button')}
          </Button>
          {downloaded && (
            <p role="status" className="text-[13px] text-ink-soft">
              {t('this-week.cal.done')}
            </p>
          )}
        </Card>
      )}

      <NextStep from="this-week" />
    </div>
  )
}

type T = (key: string, vars?: Record<string, string | number>) => string

/** `ticked` is null before Start: the list reads as a preview, with nothing to tick. */
function ActionRow(props: {
  a: WeeklyAction
  lang: Lang
  t: T
  ticked: boolean | null
  onTick: (id: WeeklyActionId, ticked: boolean) => void
}) {
  const { a, t, ticked } = props
  const title = t(`this-week.action.${a.id}.title`)
  const text = (
    <span className="min-w-0 space-y-0.5">
      <span className={`block text-[14px] font-bold leading-snug ${ticked ? 'text-ink-faint line-through' : ''}`}>
        {title}
      </span>
      <span className="block text-[13px] leading-relaxed text-ink-soft">{t(`this-week.action.${a.id}.body`)}</span>
      <span className="block text-xs text-ink-faint">{t('plan.actions.minutes', { n: a.minutes })}</span>
    </span>
  )
  return (
    <li data-action={a.id} className="rounded-xl border border-line px-3 py-2.5">
      {ticked == null ? (
        <div className="flex items-start gap-2.5">{text}</div>
      ) : (
        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 shrink-0 accent-saffron"
            checked={ticked}
            onChange={(e) => props.onTick(a.id, e.target.checked)}
          />
          {text}
        </label>
      )}
      {a.tool != null && (
        <a
          href={toolHref(props.lang, a.tool)}
          className={`inline-flex min-h-[44px] items-center text-[14px] font-semibold text-saffron-strong underline ${ticked == null ? '' : 'ml-6'}`}
        >
          {t(`this-week.action.${a.id}.open`)}
        </a>
      )}
    </li>
  )
}
