import { useEffect, useMemo, useState } from 'react'
import { BUILD_DAY } from '../../lib/useToday'
import { addDays, epfoDateOverlap, lastWorkingDay } from '../../engine/dates'
import { IslandRoot } from '../../components/IslandRoot'
import {
  Card,
  ResultHeading,
  CopyButton,
  DateField,
  Disclaimer,
  NoticeMonthsNudge,
  NumberField,
  Receipt,
  Select,
  TextField,
  VerdictBanner,
} from '../../components/ui'
import { NextStep } from '../../components/NextStep'
import { PlanDatesNote } from '../../components/PlanDatesNote'
import { TOOL_SOURCES } from '../../data/sources'
import { loadPlanDates, seedFromPlan, stillFromPlan, type PlanDateMap, type PlanDates } from '../../data/planDates'
import { loadCurrentJob, rememberCurrentJob } from '../../data/currentJob'
import { formatLongDate } from '../../lib/formatDate'
import { readJson, writeJson } from '../../lib/storage'
import { useLang, useT, type Lang } from '../../i18n'

const STORAGE_KEY = 'switchkarle.resignation.v1' as const

type Tone = 'professional' | 'grateful' | 'firm'

interface Draft {
  company: string
  manager: string
  role: string
  yourName: string
  empId: string
  resignDate: string
  noticeDays: number
  newJoinDate: string
  tone: Tone
}

/** The resign date picked on the home plan lands here on a first visit (UX-15). */
const PLAN_MAP = { resignDate: 'resignDate' } as const satisfies PlanDateMap<Draft>

/** Local calendar date, not UTC — a 1 AM IST resignation must not say yesterday. */
function todayISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function ResignationLetterTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="resignation-letter">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const { lang } = useLang()
  const [draft, setDraft] = useState<Draft>({
    company: '',
    manager: '',
    role: '',
    yourName: '',
    empId: '',
    resignDate: BUILD_DAY,
    noticeDays: 90,
    newJoinDate: '',
    tone: 'professional',
  })
  const [hydrated, setHydrated] = useState(false)
  /** The plan dates placed on boot; empty when the tool had its own saved draft. */
  const [seeded, setSeeded] = useState<PlanDates>({})

  useEffect(() => {
    // The letter goes to the current employer, so the notice period is the
    // current job's — from the shared record, never the new offer's.
    const job = loadCurrentJob()
    const saved = readJson<Draft | null>(STORAGE_KEY, null)
    if (saved) {
      setDraft({ ...saved, noticeDays: job.noticePeriodDays ?? saved.noticeDays })
    } else {
      // A first visit dates the letter on the plan's resign date when there is
      // one, and on today otherwise.
      const planned = seedFromPlan(
        {
          company: '',
          manager: '',
          role: '',
          yourName: '',
          empId: '',
          resignDate: todayISO(),
          noticeDays: job.noticePeriodDays ?? 90,
          newJoinDate: '',
          tone: 'professional',
        } satisfies Draft,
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

  const notice = Math.max(1, Math.round(draft.noticeDays) || 1)
  const lwd = useMemo(() => {
    try {
      return lastWorkingDay(draft.resignDate, notice)
    } catch {
      return draft.resignDate
    }
  }, [draft.resignDate, notice])

  /** The earlier reading of the last working day: a letter that counts the
   *  resignation day itself as day one ends one day before `lwd`. */
  const lwdEarlier = useMemo(() => {
    try {
      return addDays(lwd, -1)
    } catch {
      return ''
    }
  }, [lwd])

  // Checked against the later reading (`lwd`), so a join date that overlaps on
  // either count is flagged (TR2-03).
  const overlap =
    lwd !== '' &&
    draft.newJoinDate.trim().length >= 10 &&
    (() => {
      try {
        return epfoDateOverlap(lwd, draft.newJoinDate)
      } catch {
        return false
      }
    })()

  /** EPFO's portal balks at two employers on overlapping days, so the first
   *  date that cannot overlap on either reading is the day after the later
   *  last working day (TR2-03). */
  const earliestSafeJoin = useMemo(() => {
    if (lwd === '') return ''
    try {
      return addDays(lwd, 1)
    } catch {
      return ''
    }
  }, [lwd])

  const letter = useMemo(() => buildLetter(draft, lwd, t, lang), [draft, lwd, t, lang])
  const canCopy =
    draft.yourName.trim() !== '' &&
    draft.manager.trim() !== '' &&
    draft.company.trim() !== '' &&
    draft.role.trim() !== '' &&
    !letter.includes('[')
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))
  const fromPlan = stillFromPlan(draft, seeded, PLAN_MAP)

  return (
    <div data-tool="resignation-letter" className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <VerdictBanner>{t('resignation-letter.verdict', { lwd: formatLongDate(lwd, lang) })}</VerdictBanner>
        {lwdEarlier !== '' && (
          <p className="text-[14px] leading-relaxed text-ink-soft">
            {t('resignation-letter.verdictNext', { lwdNext: formatLongDate(lwdEarlier, lang) })}
          </p>
        )}
        <PlanDatesNote dates={fromPlan} />
        <Receipt ids={TOOL_SOURCES['resignation-letter']} />
        {overlap && <p className="text-[14px] leading-relaxed text-amberflag">{t('resignation-letter.epfo')}</p>}
        {earliestSafeJoin !== '' && (
          <p className="tnum text-[13px] text-ink-soft">
            {t('resignation-letter.earliestJoin', { date: formatLongDate(earliestSafeJoin, lang) })}
          </p>
        )}
        <Card>
          <pre className="whitespace-pre-wrap font-sans text-[15px] leading-relaxed">{letter}</pre>
          <div className="mt-4">
            {canCopy ? (
              <CopyButton text={letter} label={t('ui.copyLetter')} copiedLabel={t('ui.copied')} />
            ) : (
              <p className="text-[13px] font-semibold text-amberflag">{t('resignation-letter.copyBlocked')}</p>
            )}
          </div>
        </Card>
        <Disclaimer>{t('hr.disclaimer')}</Disclaimer>
      </div>
      <Card className="space-y-3 lg:row-span-2 lg:sticky lg:top-20">
        <h2 className="text-[18px] font-semibold leading-snug">{t('resignation-letter.formTitle')}</h2>
        <p className="text-xs leading-snug text-ink-faint">{t('resignation-letter.formHint')}</p>
        <TextField label={t('resignation-letter.company')} value={draft.company} onChange={(v) => set({ company: v })} />
        <TextField label={t('resignation-letter.manager')} value={draft.manager} onChange={(v) => set({ manager: v })} />
        <TextField label={t('resignation-letter.role')} value={draft.role} onChange={(v) => set({ role: v })} />
        <TextField
          label={t('resignation-letter.yourName')}
          hint={t('resignation-letter.yourNameHint')}
          value={draft.yourName}
          onChange={(v) => set({ yourName: v })}
        />
        <TextField
          label={t('resignation-letter.empId')}
          hint={t('resignation-letter.empIdHint')}
          value={draft.empId}
          onChange={(v) => set({ empId: v })}
        />
        <DateField label={t('resignation-letter.date')} value={draft.resignDate} onChange={(v) => set({ resignDate: v })} />
        <NumberField
          integer
          label={t('resignation-letter.notice')}
          suffix={t('unit.days')}
          value={draft.noticeDays}
          onChange={(v) => {
            set({ noticeDays: v })
            rememberCurrentJob({ noticePeriodDays: v })
          }}
        />
        <NoticeMonthsNudge
          value={draft.noticeDays}
          t={t}
          onUse={(days) => {
            set({ noticeDays: days })
            rememberCurrentJob({ noticePeriodDays: days })
          }}
        />
        <DateField
          label={t('resignation-letter.join')}
          hint={t('resignation-letter.joinHint')}
          value={draft.newJoinDate}
          onChange={(v) => set({ newJoinDate: v })}
        />
        <Select
          label={t('resignation-letter.tone')}
          value={draft.tone}
          onChange={(v) => set({ tone: v })}
          options={[
            { value: 'professional', label: t('resignation-letter.tone.professional') },
            { value: 'grateful', label: t('resignation-letter.tone.grateful') },
            { value: 'firm', label: t('resignation-letter.tone.firm') },
          ]}
        />
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="resignation-letter" />
    </div>
  )
}

/** Dates go into the letter as "28 January 2027", never ISO: it is sent to a person. */
function buildLetter(
  d: Draft,
  lwd: string,
  t: (k: string, v?: Record<string, string | number>) => string,
  lang: Lang,
): string {
  const company = d.company.trim() || '[Company]'
  const manager = d.manager.trim() || '[Manager name]'
  const role = d.role.trim() || '[Role]'
  const opening = t(`resignation-letter.body.${d.tone}`, {
    manager,
    company,
    role,
    date: formatLongDate(d.resignDate, lang),
    lwd: formatLongDate(lwd, lang),
  })
  const empIdLine = d.empId.trim() ? `\nEmployee ID: ${d.empId.trim()}` : ''
  return `${opening}\n${d.yourName.trim()}${empIdLine}`
}
