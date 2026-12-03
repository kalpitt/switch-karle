import { useEffect, useMemo, useState } from 'react'
import { auditFnF, disputeItems, estimateFnF, type FnFEstimate } from '../../engine/fnf'
import { dayOfMonth, isIsoDate } from '../../engine/dates'
import { moneyDueAfter } from '../../engine/noticeTracker'
import { formatINR } from '../../engine/format'
import { IslandRoot } from '../../components/IslandRoot'
import {
  Card,
  ResultHeading,
  CopyButton,
  DateField,
  Disclaimer,
  Ledger,
  MoneyField,
  NumberField,
  Receipt,
  ResultHero,
  ShareRow,
  TextField,
  Toggle,
} from '../../components/ui'
import { PrivacyLine } from '../../components/PrivacyLine'
import { NextStep } from '../../components/NextStep'
import { PlanDatesNote } from '../../components/PlanDatesNote'
import { FNF_LAYOFF_SOURCES, FNF_MODE_SOURCES } from '../../data/sources'
import { doorPath, LAID_OFF } from '../../data/doors'
import { fillFromCurrentJob, loadCurrentJob, rememberCurrentJob } from '../../data/currentJob'
import { loadPlanDates, seedFromPlan, stillFromPlan, type PlanDateMap, type PlanDates } from '../../data/planDates'
import { readJson, writeJson } from '../../lib/storage'
import { useLang, useT, type Lang } from '../../i18n'
import { formatLongDate } from '../../lib/formatDate'
import { englishPath } from '../../lib/langPath'
import { withBase } from '../../lib/base'

const STORAGE_KEY = 'switchkarle.fnf.v1' as const

/**
 * `checker`: the person has HR's settlement sheet and checks it (the tool as it
 * always was). `estimate` (2026-11-28): no sheet yet, often after a layoff, so
 * the tool works out what HR should pay instead.
 */
type Mode = 'checker' | 'estimate'

interface Draft {
  /** Set only when the person taps a choice. Drafts saved before 2026-11-28 have none. */
  mode?: Mode
  joinDate: string
  lastWorkingDay: string
  monthlyBasic: number
  monthlyGross: number
  unpaidLeaveDays: number
  noticeRecovery: number
  gratuityEligible: boolean
  /** Earned leave left, estimate mode only. 0 adds no leave line. */
  leaveDays: number
  /** Estimate mode: the employer ended the job (IR Code s.70). */
  laidOff: boolean
  /** Laid off: they gave at least one month's written notice. */
  noticeGiven: boolean
  /** Laid off: mainly managerial or admin, or a supervisor on more than ₹18,000 (s.2(zr)). */
  notWorker: boolean
  /** Only used to address the dispute mail. Never leaves the device. */
  hrName: string
  yourName: string
}

const DEFAULT_DRAFT: Draft = {
  joinDate: '2021-08-01',
  lastWorkingDay: '2026-08-31',
  monthlyBasic: 80_000,
  monthlyGross: 150_000,
  unpaidLeaveDays: 0,
  noticeRecovery: 0,
  gratuityEligible: true,
  leaveDays: 0,
  laidOff: false,
  noticeGiven: false,
  notWorker: false,
  hrName: '',
  yourName: '',
}

/**
 * Someone who opened this from the laid-off page (decision D, 2026-11-28) has
 * usually not been given a sheet yet. Same-origin referrer only, read here
 * rather than in Base.astro's inline script, whose CSP hash stays put.
 */
function arrivedFromLaidOff(): boolean {
  try {
    if (!document.referrer) return false
    const from = new URL(document.referrer)
    const base = import.meta.env.BASE_URL || '/'
    return from.origin === location.origin && englishPath(from.pathname, base) === withBase(doorPath(LAID_OFF))
  } catch {
    return false
  }
}

/** A draft without its mode: switching modes is not typing a number, so the Example bar stays. */
const figures = (d: Draft): string => JSON.stringify({ ...d, mode: undefined })

/** The plan's join date and last working day land here on a first visit (UX-16). */
const PLAN_MAP = { joinDate: 'joinDate', lastWorkingDay: 'lastWorkingDay' } as const satisfies PlanDateMap<Draft>

export default function FnfCheckerTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="fnf-checker">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const { lang } = useLang()
  const [draft, setDraft] = useState<Draft>(DEFAULT_DRAFT)
  const [hydrated, setHydrated] = useState(false)
  /** What first paint showed when nothing was saved here; the example the user has not yet edited. */
  const [example, setExample] = useState<Draft | null>(DEFAULT_DRAFT)
  /** The plan dates placed on boot; empty when the tool had its own saved draft. */
  const [seeded, setSeeded] = useState<PlanDates>({})
  // Shared with the door and the gratuity calculator. Unknown reads as five
  // days in the engine; the switch below lets the person pick here too, and
  // writes the answer back so every tool agrees (decided 2026-11-07).
  const [workWeekDays, setWorkWeekDays] = useState<5 | 6 | undefined>(undefined)
  // Same: read-only from the door's coveredByAct answer. A user who told the
  // door their employer never had ten employees must not get a gratuity flag
  // here that assumes the Code reaches them.
  const [coveredByAct, setCoveredByAct] = useState<boolean | undefined>(undefined)
  // Read-only too: basic + DA as typed in the plan's "what this is worth" or
  // the gratuity tool. Gratuity is paid on basic + DA, so when it is known the
  // gratuity line uses it rather than this tool's plain-basic field (N4).
  const [basicDA, setBasicDA] = useState<number | undefined>(undefined)
  // The mode when the draft has none: estimate when the person came from the
  // laid-off page, otherwise the checker. A tapped choice is saved and wins.
  const [arrivalMode, setArrivalMode] = useState<Mode>('checker')

  useEffect(() => {
    // Basic is shared. Gross is seed-only: the field is what the F&F sheet
    // CLAIMS, which is the very thing this tool audits against the recomputed
    // figure. Overlaying the record on a saved draft would replace the claimed
    // number with the real one on every visit, so the audit would compare the
    // sheet against itself and report no gap.
    const job = loadCurrentJob()
    setWorkWeekDays(job.workWeekDays)
    setCoveredByAct(job.coveredByAct)
    setBasicDA(job.monthlyBasicDA)
    // From the laid-off page: estimate mode, and the layoff question starts answered.
    const arrivedLaidOff = arrivedFromLaidOff()
    if (arrivedLaidOff) setArrivalMode('estimate')
    const saved = readJson<Partial<Draft> | null>(STORAGE_KEY, null)
    const fill = (d: Draft) =>
      fillFromCurrentJob(
        d,
        job,
        { shared: { monthlyBasic: 'monthlyBasic' }, seedOnly: { monthlyGross: 'monthlyGross' } },
        saved != null,
      )
    if (saved) {
      // Spread over the default so a draft saved before the mail fields existed
      // hydrates with empty names instead of undefined.
      // A draft from before 2026-11-28 has no mode and no leave days: the
      // default fills leave days, and a missing or unknown mode is left unset.
      const mode = saved.mode === 'checker' || saved.mode === 'estimate' ? saved.mode : undefined
      setDraft(fill({ ...DEFAULT_DRAFT, ...saved, mode }))
      setExample(null)
    } else {
      // No draft here yet: the plan's dates replace the sample ones. The
      // settlement figures stay a worked example until the person types the
      // ones their F&F sheet claims, so the Example tag stays too.
      const planned = seedFromPlan(arrivedLaidOff ? { ...DEFAULT_DRAFT, laidOff: true } : DEFAULT_DRAFT, loadPlanDates(), PLAN_MAP, false)
      const boot = fill(planned.draft)
      setDraft(boot)
      setSeeded(planned.seeded)
      setExample(boot)
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    writeJson(STORAGE_KEY, draft)
  }, [draft, hydrated])

  const input = useMemo(
    () => ({
      joinDate: draft.joinDate,
      lastWorkingDay: draft.lastWorkingDay,
      monthlyBasic: draft.monthlyBasic,
      monthlyBasicDA: basicDA,
      monthlyGross: draft.monthlyGross,
      unpaidLeaveDays: draft.unpaidLeaveDays,
      payslipLines: [
        { id: 'salary', label: t('fnf-checker.salary'), amount: draft.monthlyGross, kind: 'earning' as const },
      ],
      recoveries:
        draft.noticeRecovery > 0
          ? [{ id: 'notice', label: t('fnf-checker.notice'), amount: draft.noticeRecovery, kind: 'deduction' as const }]
          : [],
      gratuityEligible: draft.gratuityEligible,
      workWeekDays,
      coveredByAct,
    }),
    [draft, t, workWeekDays, coveredByAct, basicDA],
  )
  const result = useMemo(() => {
    try {
      return auditFnF(input)
    } catch {
      return null
    }
  }, [input])
  // The five-day assumption is said only where it changes the answer: the same
  // sheet recomputed on a six-day week gives a different gratuity (RC-02).
  const weekChangesGratuity = useMemo(() => {
    if (workWeekDays !== undefined || result == null) return false
    try {
      return auditFnF({ ...input, workWeekDays: 6 }).gratuityNotOnSheet !== result.gratuityNotOnSheet
    } catch {
      return false
    }
  }, [input, result, workWeekDays])
  const usesBasicDA = basicDA != null && basicDA > 0 && draft.gratuityEligible
  const disputes = useMemo(() => {
    if (!result) return []
    try {
      return disputeItems(input, result)
    } catch {
      return []
    }
  }, [input, result])

  const mode: Mode = draft.mode ?? arrivalMode
  const estimating = mode === 'estimate'
  const estimate = useMemo<FnFEstimate | null>(() => {
    if (!estimating) return null
    try {
      return estimateFnF({
        joinDate: draft.joinDate,
        lastWorkingDay: draft.lastWorkingDay,
        monthlyBasic: draft.monthlyBasic,
        monthlyBasicDA: basicDA,
        monthlyGross: draft.monthlyGross,
        unpaidLeaveDays: draft.unpaidLeaveDays,
        leaveDays: draft.leaveDays,
        // No sheet, so nothing has been recovered yet: the notice field is the checker's.
        recoveries: [],
        workWeekDays,
        coveredByAct,
        laidOff: draft.laidOff ? { noticeGiven: draft.noticeGiven, worker: !draft.notWorker } : undefined,
      })
    } catch {
      return null
    }
  }, [estimating, draft, basicDA, workWeekDays, coveredByAct])
  const estimateGratuity = estimate?.lines.find((l) => l.id === 'gratuity')?.amount ?? 0
  // Same rule as the checker's line below: say the five-day assumption only where it changes the answer.
  const estimateWeekMatters = useMemo(() => {
    if (!estimating || workWeekDays !== undefined || estimate == null) return false
    try {
      const six = estimateFnF({
        joinDate: draft.joinDate,
        lastWorkingDay: draft.lastWorkingDay,
        monthlyBasic: draft.monthlyBasic,
        monthlyBasicDA: basicDA,
        monthlyGross: draft.monthlyGross,
        unpaidLeaveDays: draft.unpaidLeaveDays,
        leaveDays: draft.leaveDays,
        recoveries: [],
        workWeekDays: 6,
        coveredByAct,
        laidOff: draft.laidOff ? { noticeGiven: draft.noticeGiven, worker: !draft.notWorker } : undefined,
      })
      return six.total !== estimate.total
    } catch {
      return false
    }
  }, [estimating, estimate, draft, basicDA, workWeekDays, coveredByAct])

  /** Nothing typed in this tool yet = worked example, even where the record filled a field. */
  const isExample = figures(draft) === figures(example ?? DEFAULT_DRAFT)

  const verdict =
    result == null
      ? null
      : result.netPayable < 0
        ? t('fnf-checker.verdict.owe', { amount: formatINR(-result.netPayable) })
        : t('fnf-checker.verdict.pay', { amount: formatINR(result.netPayable) })
  // Typing after arriving from the laid-off page keeps the estimate on the next
  // visit too, which may not come from that page (the reload's referrer would hide this).
  const set = (patch: Partial<Draft>) =>
    setDraft((d) => ({ ...d, ...(d.mode == null && arrivalMode === 'estimate' ? { mode: arrivalMode } : {}), ...patch }))
  const fromPlan = stillFromPlan(draft, seeded, PLAN_MAP)
  /** Both dates are the plan's, so only figures can still be samples. */
  const planDated = fromPlan.joinDate !== undefined && fromPlan.lastWorkingDay !== undefined
  // A plan-derived last working day rests on our day-one reading: say so on the receipt.
  const modeSources: readonly string[] =
    estimating && draft.laidOff ? [...FNF_MODE_SOURCES.estimate, ...FNF_LAYOFF_SOURCES] : FNF_MODE_SOURCES[mode]
  const receiptIds = fromPlan.lastWorkingDay ? [...modeSources, 'last-working-day'] : modeSources

  const copyText =
    result && verdict
      ? [
          verdict,
          ...result.lines.map(
            (line) =>
              `${t(`fnf-checker.line.${line.id}`, { fallbackLabel: line.label })}: ${formatINR(line.claimed)} → ${formatINR(line.recomputed)}${
                line.delta !== 0 ? ` (${formatINR(line.delta)})` : ''
              }`,
          ),
          t('ui.disclaimer'),
        ].join('\n')
      : ''

  const gratuityBase = basicDA != null && basicDA > 0 ? basicDA : draft.monthlyBasic
  const finalDay = (() => {
    try {
      return dayOfMonth(draft.lastWorkingDay)
    } catch {
      return null
    }
  })()
  const estimateLabel = (id: string) =>
    id === 'salary-final-month'
      ? t('fnf-checker.estimate.line.salary-final-month', { date: formatLongDate(draft.lastWorkingDay, lang) })
      : id === 'unpaid-leave'
        ? t('fnf-checker.line.unpaid-leave')
        : t(`fnf-checker.estimate.line.${id}`, { fallbackLabel: id })
  /** The working under each line, so the figure is never a bare number. */
  const estimateHow = (id: string): string | null => {
    if (id === 'salary-final-month' && finalDay)
      return t('fnf-checker.estimate.salaryHow', {
        day: finalDay.day,
        days: finalDay.daysInMonth,
        gross: formatINR(draft.monthlyGross),
      })
    if (id === 'gratuity') {
      if (estimate && estimate.payableYears > 0)
        return t('fnf-checker.estimate.gratuityHow', { years: estimate.payableYears, basic: formatINR(gratuityBase) })
      return coveredByAct === false ? t('gratuity.note.act-may-not-apply') : t('fnf-checker.estimate.gratuityNone')
    }
    if (id === 'retrenchment' && estimate?.retrenchment)
      return t('fnf-checker.estimate.retrenchmentHow', { years: estimate.retrenchment.years, basic: formatINR(gratuityBase) })
    if (id === 'notice-pay') return t('fnf-checker.estimate.noticePayHow', { basic: formatINR(gratuityBase) })
    if (id === 'leave-encashment')
      return t('fnf-checker.estimate.leaveHow', { days: draft.leaveDays, basic: formatINR(draft.monthlyBasic) })
    if (id === 'unpaid-leave')
      return t('fnf-checker.estimate.unpaidHow', { days: draft.unpaidLeaveDays, gross: formatINR(draft.monthlyGross) })
    return null
  }
  /** Why layoff pay is missing, or that its figure is a floor. */
  const layoffNote = !estimating || !draft.laidOff || estimate == null
    ? null
    : draft.notWorker
      ? 'fnf-checker.estimate.layoffNotWorker'
      : estimate.retrenchment && !estimate.retrenchment.eligible
        ? 'fnf-checker.estimate.layoffUnderYear'
        : 'fnf-checker.estimate.layoffFloor'
  const estimateVerdict =
    estimate == null
      ? null
      : estimate.total < 0
        ? t('fnf-checker.estimate.verdictOwe')
        : t('fnf-checker.estimate.verdict', { amount: formatINR(estimate.total) })
  const estimateMail =
    estimate && isIsoDate(draft.lastWorkingDay)
      ? t('fnf-checker.estimate.mail', {
          lwd: formatLongDate(draft.lastWorkingDay, lang),
          gratuity: estimate.lines.some((l) => l.id === 'retrenchment')
            ? t(estimateGratuity > 0 ? 'fnf-checker.estimate.mailLayoffGratuity' : 'fnf-checker.estimate.mailLayoff')
            : estimateGratuity > 0
              ? t('fnf-checker.estimate.mailGratuity')
              : '',
          amount: formatINR(estimate.total),
        })
      : ''
  const totalLabel = t(estimateGratuity > 0 ? 'fnf-checker.estimate.totalWithGratuity' : 'fnf-checker.estimate.total')
  const estimateCopy =
    estimate && estimateVerdict
      ? [
          estimateVerdict,
          ...estimate.lines.map((line) => {
            const how = estimateHow(line.id)
            return `${estimateLabel(line.id)}: ${formatINR(line.amount)}${how ? ` (${how})` : ''}`
          }),
          `${totalLabel}: ${formatINR(estimate.total)}`,
          ...(layoffNote ? [t(layoffNote)] : []),
          t(draft.laidOff ? 'fnf-checker.estimate.notIncludedLaidOff' : 'fnf-checker.estimate.notIncluded'),
          t('ui.disclaimer'),
        ].join('\n')
      : ''

  const label = (id: string) => t(`fnf-checker.line.${id}`, { fallbackLabel: id })
  const mail = [
    disputes.length === 1 ? t('fnf-checker.mail.subjectOne') : t('fnf-checker.mail.subject', { n: disputes.length }),
    '',
    t('fnf-checker.mail.greeting', { hr: draft.hrName.trim() || t('fnf-checker.mail.hrTeam') }),
    '',
    t('fnf-checker.mail.intro', { lwd: formatLongDate(draft.lastWorkingDay, lang) }),
    '',
    ...disputes.map((item, i) =>
      t(`fnf-checker.mail.${item.kind}`, {
        n: i + 1,
        label: label(item.id),
        claimed: formatINR(item.claimed),
        recomputed: formatINR(item.recomputed),
        delta: formatINR(Math.abs(item.delta)),
      }),
    ),
    '',
    t('fnf-checker.mail.close'),
    '',
    t('fnf-checker.mail.signoff', { name: draft.yourName.trim() }),
  ].join('\n')
  const canSend = disputes.length > 0 && draft.yourName.trim() !== ''

  return (
    <div data-tool="fnf-checker" className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        {estimating ? (
          estimate && estimateVerdict ? (
            <ResultHero
              sample={isExample}
              sampleNote={planDated ? t('plan-dates.sampleNote') : undefined}
              label={t(estimate.total < 0 ? 'hero.fnf-checker.estimate.owe' : 'hero.fnf-checker.estimate')}
              value={formatINR(Math.abs(estimate.total))}
              verdict={estimateVerdict}
              tone={estimate.total < 0 ? 'alarm' : 'neutral'}
            >
              <Ledger
                rows={[
                  ...estimate.lines.map((line) => {
                    const how = estimateHow(line.id)
                    return {
                      label: (
                        <span data-estimate-line={line.id}>
                          {estimateLabel(line.id)}
                          {how && <span className="block text-[12px] leading-snug text-ink-faint">{how}</span>}
                          {/* The convention is said where the figure is, not only behind the receipt's tap. */}
                          {line.id === 'salary-final-month' && (
                            <span className="block text-[12px] leading-snug text-ink-faint">
                              {t('sourceNote.final-month-salary')}
                            </span>
                          )}
                        </span>
                      ),
                      value: formatINR(line.amount),
                      tone: line.amount < 0 ? ('loss' as const) : undefined,
                    }
                  }),
                  { label: totalLabel, value: formatINR(estimate.total), strong: true },
                ]}
              />
              {layoffNote && (
                <p data-layoff-note className="text-[13px] leading-snug text-ink-soft">
                  {t(layoffNote)}
                </p>
              )}
              <p className="text-[13px] leading-snug text-ink-soft">
                {t(draft.laidOff ? 'fnf-checker.estimate.notIncludedLaidOff' : 'fnf-checker.estimate.notIncluded')}
              </p>
              <PlanDatesNote dates={fromPlan} />
              <Receipt ids={receiptIds} />
            </ResultHero>
          ) : (
            <>
              <PlanDatesNote dates={fromPlan} />
              <Receipt ids={receiptIds} />
            </>
          )
        ) : result && verdict ? (
          <ResultHero
            sample={isExample}
            sampleNote={planDated ? t('plan-dates.sampleNote') : undefined}
            label={t(result.netPayable < 0 ? 'hero.fnf-checker.owe' : 'hero.fnf-checker.pay')}
            value={formatINR(Math.abs(result.netPayable))}
            sub={
              result.gratuityNotOnSheet > 0
                ? t('fnf-checker.sub.withGratuity', { amount: formatINR(result.totalWithMissingGratuity) })
                : undefined
            }
            verdict={verdict}
            tone={result.netPayable < 0 ? 'alarm' : 'leaf'}
          >
            <PlanDatesNote dates={fromPlan} />
            <Receipt ids={receiptIds} />
          </ResultHero>
        ) : (
          <>
            <PlanDatesNote dates={fromPlan} />
            <Receipt ids={receiptIds} />
          </>
        )}
        {estimating && estimateWeekMatters && estimateGratuity > 0 && (
          <p className="text-[13px] leading-snug text-ink-soft">{t('fnf-checker.weekAssumed')}</p>
        )}
        {estimating && basicDA != null && basicDA > 0 && estimateGratuity > 0 && (
          <p className="text-[13px] leading-snug text-ink-soft">
            {t('fnf-checker.basicDAUsed', { amount: formatINR(basicDA) })}
          </p>
        )}
        {estimating && estimate && (
          <Card className="space-y-2">
            <h3 className="text-[15px] font-semibold">{t('fnf-checker.estimate.ask.title')}</h3>
            <ul className="list-disc space-y-1 pl-5 text-[14px] leading-relaxed">
              <li>{t('fnf-checker.estimate.ask.statement')}</li>
              {estimateGratuity > 0 && <li>{t('fnf-checker.estimate.ask.gratuity')}</li>}
              <li>{t('fnf-checker.estimate.ask.date')}</li>
            </ul>
            <p className="text-[13px] leading-snug text-ink-soft">{t('fnf-checker.estimate.ask.then')}</p>
            {isIsoDate(draft.lastWorkingDay) && (
              <p data-money-due className="text-[14px] font-semibold leading-relaxed">
                {t('fnf-checker.estimate.due', {
                  wagesBy: formatLongDate(moneyDueAfter(draft.lastWorkingDay).wagesBy, lang),
                  gratuityBy: formatLongDate(moneyDueAfter(draft.lastWorkingDay).gratuityBy, lang),
                })}
              </p>
            )}
          </Card>
        )}
        {estimating && !isExample && estimate && estimate.total > 0 && isIsoDate(draft.lastWorkingDay) && (
          <Card className="space-y-2">
            <h3 className="text-[15px] font-semibold">{t('fnf-checker.estimate.mailTitle')}</h3>
            <pre data-hr-mail className="whitespace-pre-wrap rounded-xl bg-paper p-3 font-sans text-[13px] leading-relaxed">
              {estimateMail}
            </pre>
            <CopyButton text={estimateMail} label={t('fnf-checker.estimate.mailCopy')} copiedLabel={t('ui.copied')} />
          </Card>
        )}
        {estimating && !isExample && estimate && (
          <ShareRow
            copyText={estimateCopy}
            copyLabel={t('ui.copyResult')}
            copiedLabel={t('ui.copied')}
            printLabel={t('ui.print')}
          />
        )}
        {!estimating && result && (
          <Card>
            <h3 className="mb-2 text-[15px] font-semibold">{t('fnf-checker.audit')}</h3>
            {result.lines.map((line) => (
              <p key={line.id} className="tnum flex justify-between gap-3 text-[13px]">
                <span>{t(`fnf-checker.line.${line.id}`, { fallbackLabel: line.label })}</span>
                <span>
                  {formatINR(line.claimed)} → {formatINR(line.recomputed)}
                  {line.delta !== 0 ? ` (${formatINR(line.delta)})` : ''}
                </span>
              </p>
            ))}
          </Card>
        )}
        {!estimating && result?.flags.map((f) => (
          <p key={f.id} className={`text-[13px] ${f.severity === 'red' ? 'text-alarm' : 'text-amberflag'}`}>
            {t(`fnf-checker.flag.${f.id}`, f.params)}
          </p>
        ))}
        {/* Decided 2026-09-27: an unknown work week takes the five-day reading,
            the one that agrees with a user who says gratuity is due. Said out
            loud, because on a six-day week the same dates may not qualify. */}
        {!estimating && workWeekDays === undefined && result != null && result.gratuityNotOnSheet > 0 && weekChangesGratuity && (
          <p className="text-[13px] leading-snug text-ink-soft">{t('fnf-checker.weekAssumed')}</p>
        )}
        {!estimating && usesBasicDA && result != null && result.gratuityNotOnSheet > 0 && (
          <p className="text-[13px] leading-snug text-ink-soft">
            {t('fnf-checker.basicDAUsed', { amount: formatINR(basicDA) })}
          </p>
        )}
        {!estimating && !isExample && result && (
          <Card className="space-y-3">
            <h3 className="text-[15px] font-semibold">{t('fnf-checker.mailTitle')}</h3>
            {disputes.length === 0 ? (
              <p className="text-[14px] leading-relaxed text-ink-soft">{t('fnf-checker.mailNothing')}</p>
            ) : (
              <>
                <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed">{mail}</pre>
                {canSend ? (
                  <CopyButton text={mail} label={t('ui.copyEmail')} copiedLabel={t('ui.copied')} />
                ) : (
                  <p className="text-[13px] font-semibold text-amberflag">{t('fnf-checker.mailBlocked')}</p>
                )}
                <p className="text-xs leading-relaxed text-ink-faint">{t('fnf-checker.mailNote')}</p>
              </>
            )}
          </Card>
        )}
        {!estimating && !isExample && result && (
          <ShareRow
            copyText={copyText}
            copyLabel={t('ui.copyResult')}
            copiedLabel={t('ui.copied')}
            printLabel={t('ui.print')}
          />
        )}
        <Disclaimer>{t('ui.disclaimer')}</Disclaimer>
      </div>
      <Card className="space-y-3 lg:row-span-2 lg:sticky lg:top-20">
        <fieldset className="space-y-2">
          <legend className="mb-2 text-[14px] font-semibold text-ink">{t('fnf-checker.mode.label')}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(['checker', 'estimate'] as const).map((m) => (
              <button
                key={m}
                type="button"
                data-fnf-mode={m}
                aria-pressed={mode === m}
                onClick={() => set({ mode: m })}
                className={`min-h-[44px] w-full rounded-xl border px-3 py-2.5 text-left text-[14px] font-semibold text-ink transition-colors ${
                  mode === m ? 'border-saffron bg-saffron-soft' : 'border-field bg-card hover:border-ink-soft'
                }`}
              >
                {t(`fnf-checker.mode.${m}`)}
              </button>
            ))}
          </div>
        </fieldset>
        <h2 className="text-[18px] font-semibold leading-snug">
          {t(estimating ? 'fnf-checker.estimate.formTitle' : 'fnf-checker.formTitle')}
        </h2>
        <PrivacyLine />
        <DateField label={t('fnf-checker.join')} value={draft.joinDate} onChange={(v) => set({ joinDate: v })} />
        <DateField label={t('fnf-checker.lwd')} hint={t('fnf-checker.lwdHint')} value={draft.lastWorkingDay} onChange={(v) => set({ lastWorkingDay: v })} />
        <MoneyField
          label={t('fnf-checker.basic')} hint={t('fnf-checker.basicHint')}
          placeholder={t('ui.money.placeholderMonthly')}
          value={draft.monthlyBasic}
          onChange={(v) => {
            set({ monthlyBasic: v })
            rememberCurrentJob({ monthlyBasic: v })
          }}
        />
        {/* "(claimed)" belongs to a sheet; in estimate mode there is none. */}
        <MoneyField
          label={t(estimating ? 'fnf-checker.estimate.gross' : 'fnf-checker.gross')}
          hint={t('fnf-checker.grossHint')}
          placeholder={t('ui.money.placeholderMonthly')}
          value={draft.monthlyGross}
          onChange={(v) => set({ monthlyGross: v })}
        />
        <NumberField label={t('fnf-checker.unpaid')} suffix={t('unit.days')} value={draft.unpaidLeaveDays} onChange={(v) => set({ unpaidLeaveDays: v })} />
        {estimating ? (
          <NumberField
            label={t('fnf-checker.estimate.leave')}
            hint={t('fnf-checker.estimate.leaveHint')}
            suffix={t('unit.days')}
            integer
            value={draft.leaveDays}
            onChange={(v) => set({ leaveDays: v })}
          />
        ) : (
          <>
            <MoneyField label={t('fnf-checker.noticeAmt')} hint={t('fnf-checker.noticeHint')} value={draft.noticeRecovery} onChange={(v) => set({ noticeRecovery: v })} />
            <Toggle label={t('fnf-checker.gratuity')} hint={t('fnf-checker.gratuityHint')} checked={draft.gratuityEligible} onChange={(v) => set({ gratuityEligible: v })} />
          </>
        )}
        {estimating && (
          <div data-layoff-questions className="space-y-3">
            <Toggle label={t('fnf-checker.estimate.laidOff')} hint={t('fnf-checker.estimate.laidOffHint')} checked={draft.laidOff} onChange={(v) => set({ laidOff: v })} />
            {draft.laidOff && (
              <>
                <Toggle label={t('fnf-checker.estimate.noticeGiven')} checked={draft.noticeGiven} onChange={(v) => set({ noticeGiven: v })} />
                <Toggle label={t('fnf-checker.estimate.notWorker')} hint={t('fnf-checker.estimate.notWorkerHint')} checked={draft.notWorker} onChange={(v) => set({ notWorker: v })} />
              </>
            )}
          </div>
        )}
        {/* Estimate mode always works gratuity out, so it always needs the week. */}
        {(estimating || draft.gratuityEligible) && (
          <>
            <Toggle
              label={t('gratuity.week5.label')}
              checked={(workWeekDays ?? 5) === 5}
              onChange={(v) => {
                const week = v ? 5 : 6
                setWorkWeekDays(week)
                rememberCurrentJob({ workWeekDays: week })
              }}
            />
            {/* Decided 2026-11-07: five days until the person picks, said plainly. */}
            {workWeekDays === undefined && (
              <p className="text-[13px] leading-snug text-ink-soft">{t('gratuity.weekAssumed')}</p>
            )}
          </>
        )}
        {/* Only the dispute mail uses these, and estimate mode has no mail. */}
        {!estimating && (
          <>
            <TextField
              label={t('fnf-checker.mailHr')}
              hint={t('fnf-checker.mailHrHint')}
              value={draft.hrName}
              onChange={(v) => set({ hrName: v })}
            />
            <TextField label={t('fnf-checker.mailYou')} value={draft.yourName} onChange={(v) => set({ yourName: v })} />
          </>
        )}
        <p className="text-xs leading-snug text-ink-faint">{t('ui.currentJob')}</p>
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="fnf-checker" />
    </div>
  )
}
