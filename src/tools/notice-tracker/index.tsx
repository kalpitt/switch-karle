import { useEffect, useMemo, useState } from 'react'
import { IslandRoot } from '../../components/IslandRoot'
import {
  Card,
  ResultHeading,
  DateField,
  Disclaimer,
  NoticeMonthsNudge,
  NumberField,
  ProgressStrip,
  Receipt,
  ResultHero,
} from '../../components/ui'
import { NextStep } from '../../components/NextStep'
import { PlanDatesNote } from '../../components/PlanDatesNote'
import { TOOL_SOURCES } from '../../data/sources'
import { loadPlanDates, seedFromPlan, stillFromPlan, type PlanDateMap, type PlanDates } from '../../data/planDates'
import { noticeTracker, type NoticeItemId } from '../../engine/noticeTracker'
import { noticeTone } from './tone'
import { todayIso } from '../../lib/today'
import { BUILD_DAY } from '../../lib/useToday'
import { loadCurrentJob, rememberCurrentJob } from '../../data/currentJob'
import { NOTICE_TOOL } from '../../data/noticeLinks'
import { TOOLS } from '../../data/tools'
import { formatLongDate } from '../../lib/formatDate'
import { readJson, writeJson } from '../../lib/storage'
import { useLang, useT, type Lang } from '../../i18n'
import { toolHref } from '../../lib/toolHref'

const STORAGE_KEY = 'switchkarle.notice.v1' as const

interface Draft {
  resignDate: string
  noticePeriodDays: number
  done: NoticeItemId[]
}

function emptyDraft(): Draft {
  return { resignDate: BUILD_DAY, noticePeriodDays: 90, done: [] }
}

/** The resign date picked on the home plan lands here on a first visit (UX-15). */
const PLAN_MAP = { resignDate: 'resignDate' } as const satisfies PlanDateMap<Draft>

/** A milestone row is a doorway: the tool that does the thing sits beside it. */
function MilestoneLink({ id, lang, done }: { id: NoticeItemId; lang: Lang; done: boolean }) {
  const t = useT()
  const slug = NOTICE_TOOL[id]
  if (!slug || done) return null
  const tool = TOOLS.find((entry) => entry.slug === slug)
  if (!tool) return null
  // What the link is for, in plain words (round 3); the tool's name only if a row has none.
  const linkKey = `notice-tracker.link.${id}`
  const label = t(linkKey)
  return (
    <a
      href={toolHref(lang, slug)}
      className="no-print ml-8 inline-flex min-h-[44px] max-w-full items-center self-start rounded-xl border border-line-strong px-3 py-2 text-[13px] font-semibold leading-snug text-ink-soft transition-colors hover:border-field hover:text-ink sm:ml-0 sm:shrink-0"
    >
      {label === linkKey ? t('notice-tracker.open', { tool: t(tool.titleKey) }) : label}
    </a>
  )
}

/**
 * When the money owed on leaving falls due by law, and what to do if it does
 * not come (2026-12-03). Dates from `moneyDueAfter`; the rules are on the
 * receipt (`wages-on-exit`, `gratuity-payment-time`).
 */
function MoneyDueCard({ wagesBy, gratuityBy }: { wagesBy: string; gratuityBy: string }) {
  const t = useT()
  const { lang } = useLang()
  return (
    <Card className="space-y-3">
      <h2 className="text-[16px] font-semibold leading-snug">{t('notice-tracker.money.title')}</h2>
      <div className="text-[13px] leading-relaxed">
        <p className="font-semibold tnum">{t('notice-tracker.money.wages', { date: formatLongDate(wagesBy, lang) })}</p>
        <p className="text-ink-soft">{t('notice-tracker.money.wagesWhy')}</p>
      </div>
      <div className="text-[13px] leading-relaxed">
        <p className="font-semibold tnum">{t('notice-tracker.money.gratuity', { date: formatLongDate(gratuityBy, lang) })}</p>
        <p className="text-ink-soft">{t('notice-tracker.money.gratuityWhy')}</p>
      </div>
      <div className="text-[13px] leading-relaxed">
        <h3 className="font-semibold">{t('notice-tracker.money.lateTitle')}</h3>
        <ol className="mt-1 list-decimal space-y-1 pl-5 text-ink-soft">
          <li>{t('notice-tracker.money.late1')}</li>
          <li>{t('notice-tracker.money.late2')}</li>
          <li>{t('notice-tracker.money.late3')}</li>
        </ol>
      </div>
      <a
        href={toolHref(lang, 'fnf-checker')}
        className="no-print inline-flex min-h-[44px] items-center rounded-xl border border-line-strong px-3 py-2 text-[13px] font-semibold text-ink-soft transition-colors hover:border-field hover:text-ink"
      >
        {t('notice-tracker.money.link')}
      </a>
    </Card>
  )
}

const PAPERS = ['relieving', 'experience', 'fnf', 'payslips', 'assets', 'form16'] as const

/** What to have in hand when you walk out: a list, not dated, so not in the engine. */
function PapersCard() {
  const t = useT()
  return (
    <Card className="space-y-2">
      <h2 className="text-[16px] font-semibold leading-snug">{t('notice-tracker.papers.title')}</h2>
      <p className="text-[13px] leading-relaxed text-ink-soft">{t('notice-tracker.papers.why')}</p>
      <ul className="list-disc space-y-1 pl-5 text-[13px] leading-relaxed">
        {PAPERS.map((id) => (
          <li key={id}>{t(`notice-tracker.papers.${id}`)}</li>
        ))}
      </ul>
    </Card>
  )
}

export default function NoticeTrackerTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="notice-tracker">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const { lang } = useLang()
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [asOf, setAsOf] = useState(BUILD_DAY)
  const [hydrated, setHydrated] = useState(false)
  // Example until the user edits something here or a saved tracker exists.
  // An inherited notice period alone does not count: the resign date would
  // still be invented, and the countdown would be to a resignation that did
  // not happen.
  const [touched, setTouched] = useState(false)
  /** The plan dates placed on boot; empty when the tool had its own saved draft. */
  const [seeded, setSeeded] = useState<PlanDates>({})

  useEffect(() => {
    // Notice is served at the current employer, so the period is the current
    // job's — from the shared record, never the new offer's.
    const job = loadCurrentJob()
    const saved = readJson<Draft | null>(STORAGE_KEY, null)
    setAsOf(todayIso())
    if (saved) setTouched(true)
    if (saved) {
      setDraft({ ...saved, noticePeriodDays: job.noticePeriodDays ?? saved.noticePeriodDays })
    } else {
      const planned = seedFromPlan(
        { resignDate: todayIso(), noticePeriodDays: job.noticePeriodDays ?? 90, done: [] },
        loadPlanDates(),
        PLAN_MAP,
        false,
      )
      setDraft(planned.draft)
      setSeeded(planned.seeded)
    }
    setHydrated(true)
  }, [])
  useEffect(() => {
    if (!hydrated) return
    writeJson(STORAGE_KEY, draft)
  }, [draft, hydrated])

  const result = useMemo(() => {
    try {
      return noticeTracker({ resignDate: draft.resignDate, noticePeriodDays: draft.noticePeriodDays, asOf })
    } catch {
      return null
    }
  }, [draft.resignDate, draft.noticePeriodDays, asOf])

  const fromPlan = stillFromPlan(draft, seeded, PLAN_MAP)
  // A resign date the person picked on the plan is not invented, so the
  // countdown to it is theirs and not the worked example.
  const isExample = !touched && fromPlan.resignDate === undefined
  const set = (patch: Partial<Draft>) => {
    setTouched(true)
    setDraft((d) => ({ ...d, ...patch }))
  }
  const toggle = (id: NoticeItemId) =>
    set({ done: draft.done.includes(id) ? draft.done.filter((x) => x !== id) : [...draft.done, id] })

  return (
    <div data-tool="notice-tracker" className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <ResultHero
          sample={isExample}
          label={t('hero.notice-tracker')}
          value={result && !result.served ? String(Math.max(0, result.daysLeftOnNotice)) : undefined}
          unit={` ${t('unit.days')}`}
          verdict={
            result
              ? t(result.served ? 'notice-tracker.verdict.served' : 'notice-tracker.verdict.left', {
                  lwd: formatLongDate(result.lastWorkingDay, lang),
                })
              : t('notice-tracker.verdict.served', { lwd: formatLongDate(draft.resignDate, lang) })
          }
          tone={noticeTone(result, draft.done)}
        >
          {result && !result.served && draft.noticePeriodDays > 0 && (
            <ProgressStrip
              pct={((draft.noticePeriodDays - Math.max(0, result.daysLeftOnNotice)) / draft.noticePeriodDays) * 100}
              start={formatLongDate(draft.resignDate, lang)}
              end={formatLongDate(result.lastWorkingDay, lang)}
            />
          )}
          <PlanDatesNote dates={fromPlan} />
          <Receipt ids={TOOL_SOURCES['notice-tracker']} />
        </ResultHero>
        <Card className="space-y-2">
          {result?.milestones.map((m) => {
            const checked = draft.done.includes(m.id)
            return (
              <div key={m.id} className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                <label className="flex min-w-0 cursor-pointer items-start gap-3 text-[13px] leading-relaxed">
                  <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={checked} onChange={() => toggle(m.id)} />
                  <span className={checked ? 'text-ink-faint line-through' : ''}>
                    {t(`notice-tracker.item.${m.id}`)}
                    <span className="mt-0.5 block text-ink-soft">{t(`notice-tracker.why.${m.id}`)}</span>
                    <span className="mt-0.5 block tnum text-ink-soft">
                      {t('notice-tracker.due', { date: formatLongDate(m.dueDate, lang) })}
                    </span>
                  </span>
                </label>
                <MilestoneLink id={m.id} lang={lang} done={checked} />
              </div>
            )
          })}
        </Card>
        {result && <MoneyDueCard wagesBy={result.moneyDue.wagesBy} gratuityBy={result.moneyDue.gratuityBy} />}
        <PapersCard />
        <Disclaimer>{t('ui.disclaimerContract')}</Disclaimer>
      </div>
      <Card className="space-y-3 lg:row-span-2 lg:sticky lg:top-20">
        <h2 className="text-[18px] font-semibold leading-snug">{t('notice-tracker.formTitle')}</h2>
        <DateField label={t('notice-tracker.resign')} value={draft.resignDate} onChange={(v) => set({ resignDate: v })} />
        <NumberField
          integer
          label={t('notice-tracker.notice')} hint={t('notice-tracker.noticeHint')}
          suffix={t('unit.days')}
          value={draft.noticePeriodDays}
          onChange={(v) => {
            set({ noticePeriodDays: v })
            rememberCurrentJob({ noticePeriodDays: v })
          }}
        />
        <NoticeMonthsNudge
          value={draft.noticePeriodDays}
          t={t}
          onUse={(days) => {
            set({ noticePeriodDays: days })
            rememberCurrentJob({ noticePeriodDays: days })
          }}
        />
        <p className="text-xs leading-snug text-ink-faint">{t('ui.currentJob')}</p>
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="notice-tracker" />
    </div>
  )
}
