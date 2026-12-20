import { useEffect, useMemo, useState } from 'react'
import { buyoutQuote, unservedFromDates } from '../../engine/noticeBuyout'
import { formatINR } from '../../engine/format'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { SeeAlso } from '../../components/SeeAlso'
import { Button, Card, DateField, Details, ResultHeading, Disclaimer, MoneyField, NumberField, Receipt, ResultHero, Select, ShareRow, useAsking } from '../../components/ui'
import { PrivacyLine } from '../../components/PrivacyLine'
import { TOOL_SOURCES } from '../../data/sources'
import { fillFromCurrentJob, loadCurrentJob, rememberCurrentJob } from '../../data/currentJob'
import { loadPlanDates } from '../../data/planDates'
import { readJson, writeJson } from '../../lib/storage'
import { useLang, useT, type Lang } from '../../i18n'
import { formatLongDate } from '../../lib/formatDate'

const STORAGE_KEY = 'switchkarle.notice-buyout.v1' as const

interface Draft {
  basis: 'basic' | 'gross'
  mode: 'pay' | 'recover'
  unservedDays: number
  /** Accrued leave the employer agrees to set against the unserved days. */
  leaveDaysApplied: number
  monthlyBasic: number
  monthlyGross: number
}

/** Pure fixture — what first paint shows when neither storage nor the current-job record fills it. */
/** Empty until typed (PRODUCT rule 1, 2026-12-03); no leave set against notice until told. */
const PURE_DEFAULT: Draft = {
  basis: 'basic',
  mode: 'pay',
  unservedDays: NaN,
  leaveDaysApplied: 0,
  monthlyBasic: 0,
  monthlyGross: 0,
}

export default function NoticeBuyoutTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="notice-buyout">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const [draft, setDraft] = useState<Draft>(PURE_DEFAULT)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    // Current pay comes from the current-job record, never from the Decoder:
    // a buyout is owed to the current employer out of current pay, and the
    // Decoder holds the NEW offer.
    //
    // Unserved days is seed-only. On a first visit the full notice period is
    // the right starting point — the figure if you walked out today — but once
    // the user has saved a number here it is what is LEFT after negotiating,
    // and the record must not put the contractual period back over it.
    const job = loadCurrentJob()
    const saved = readJson<Partial<Draft> | null>(STORAGE_KEY, null)
    const fill = (d: Draft) =>
      fillFromCurrentJob(
        d,
        job,
        {
          shared: { monthlyBasic: 'monthlyBasic', monthlyGross: 'monthlyGross' },
          seedOnly: { noticePeriodDays: 'unservedDays' },
        },
        saved != null,
      )
    if (saved) {
      // Spread over the fixture so a draft saved before leave netting existed
      // hydrates with zero leave rather than undefined.
      setDraft(fill({ ...PURE_DEFAULT, ...saved }))
    } else {
      setDraft(fill(PURE_DEFAULT))
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    writeJson(STORAGE_KEY, draft)
  }, [draft, hydrated])

  const filled = draft.unservedDays > 0 && draft.monthlyBasic > 0 && draft.monthlyGross > 0
  // Nothing typed yet: computed on placeholder figures so the code below has numbers, but none is shown.
  const safe = useMemo(
    () => (filled ? draft : { ...draft, unservedDays: 1, leaveDaysApplied: 0, monthlyBasic: 1, monthlyGross: 1 }),
    [draft, filled],
  )
  const result = useMemo(() => buyoutQuote(safe), [safe])
  const resultOnOtherBasis = useMemo(
    () => buyoutQuote({ ...safe, basis: safe.basis === 'basic' ? 'gross' : 'basic' }),
    [safe],
  )
  // PRODUCT rule 1 (2026-12-03): no answer until the visitor's own facts are in.
  const waiting = !filled
  const asking = useAsking(waiting, hydrated)
  const verdict =
    draft.mode === 'pay'
      ? t('notice-buyout.verdict.pay', { amount: formatINR(result.amount) })
      : t('notice-buyout.verdict.recover', { amount: formatINR(result.amount) })
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))
  // The dates helper shows a last working day, a convention: label it on the receipt (planDates.ts).
  const [showsLwd, setShowsLwd] = useState(false)

  const copyText = [
    verdict,
    `${t('notice-buyout.row.basic')}: ${formatINR(result.basis === 'basic' ? result.amount : resultOnOtherBasis.amount)}`,
    `${t('notice-buyout.row.gross')}: ${formatINR(result.basis === 'gross' ? result.amount : resultOnOtherBasis.amount)}`,
    t('ui.disclaimerContract'),
  ].join('\n')

  return (
    <div data-tool="notice-buyout" data-asking={asking ? '' : undefined} className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <ResultHero
          waiting={waiting ? t('wait.notice-buyout') : undefined}
          label={t(draft.mode === 'pay' ? 'hero.notice-buyout.pay' : 'hero.notice-buyout.recover')}
          value={formatINR(result.amount)}
          verdict={verdict}
          tone={draft.mode === 'pay' ? 'neutral' : 'amber'}
        >
          <Receipt ids={showsLwd ? [...TOOL_SOURCES['notice-buyout'], 'last-working-day'] : TOOL_SOURCES['notice-buyout']} />
        </ResultHero>
        {!waiting && (
        <>
        <Card>
          <h3 className="mb-2 text-[15px] font-semibold">{t('notice-buyout.bothBases')}</h3>
          <p className="tnum flex justify-between gap-3 text-[13px]">
            <span>{t('notice-buyout.row.basic')}</span>
            <span>
              {formatINR(result.basis === 'basic' ? result.dailyRate : resultOnOtherBasis.dailyRate)}
              /day →{' '}
              <span className="font-bold">
                {formatINR(result.basis === 'basic' ? result.amount : resultOnOtherBasis.amount)}
              </span>
            </span>
          </p>
          <p className="tnum mt-1 flex justify-between gap-3 text-[13px]">
            <span>{t('notice-buyout.row.gross')}</span>
            <span>
              {formatINR(result.basis === 'gross' ? result.dailyRate : resultOnOtherBasis.dailyRate)}
              /day →{' '}
              <span className="font-bold">
                {formatINR(result.basis === 'gross' ? result.amount : resultOnOtherBasis.amount)}
              </span>
            </span>
          </p>
        </Card>
        {result.leaveDaysApplied > 0 && (
          <p className="tnum text-[13px] text-ink-soft">
            {t('notice-buyout.leaveApplied', {
              days: result.leaveDaysApplied,
              net: result.unservedDaysNet,
              before: formatINR(result.amountBeforeLeave),
            })}
          </p>
        )}
        <p className="text-[14px] leading-relaxed text-ink-soft">{t('notice-buyout.leaveCandidate')}</p>
        <p className="text-[14px] leading-relaxed text-ink-soft">{t('notice-buyout.divisor')}</p>
        <p className="text-[14px] leading-relaxed text-amberflag">{t('notice-buyout.gstNote')}</p>
        {!waiting && (
          <ShareRow
            copyText={copyText}
            copyLabel={t('ui.copyResult')}
            copiedLabel={t('ui.copied')}
            printLabel={t('ui.print')}
          />
        )}
        </>
        )}
        <Disclaimer>{t('ui.disclaimerContract')}</Disclaimer>
      </div>
      <Card className="space-y-3 lg:row-span-2 lg:sticky lg:top-20">
        <h2 className="text-[18px] font-semibold leading-snug">{t('notice-buyout.formTitle')}</h2>
        <PrivacyLine />
        <Select
          label={t('notice-buyout.basis')}
          value={draft.basis}
          onChange={(v) => set({ basis: v })}
          options={[
            { value: 'basic', label: t('notice-buyout.basis.basic') },
            { value: 'gross', label: t('notice-buyout.basis.gross') },
          ]}
        />
        <Select
          label={t('notice-buyout.mode')}
          value={draft.mode}
          onChange={(v) => set({ mode: v })}
          options={[
            { value: 'pay', label: t('notice-buyout.mode.pay') },
            { value: 'recover', label: t('notice-buyout.mode.recover') },
          ]}
        />
        <NumberField
          integer
          allowBlank
          label={t('notice-buyout.days')}
          placeholder={t('ui.eg', { v: 30 })}
          suffix={t('unit.days')}
          value={draft.unservedDays}
          onChange={(v) => set({ unservedDays: v })}
        />
        <FromDates onLwd={setShowsLwd} onUse={(days) => set({ unservedDays: days, leaveDaysApplied: Math.min(draft.leaveDaysApplied, days) })} />
        <NumberField
          label={t('notice-buyout.leaveDays')}
          hint={t('notice-buyout.leaveDaysHint')}
          suffix={t('unit.days')}
          max={draft.unservedDays > 0 ? draft.unservedDays : undefined}
          value={draft.leaveDaysApplied}
          onChange={(v) => set({ leaveDaysApplied: draft.unservedDays > 0 ? Math.min(draft.unservedDays, v) : v })}
        />
        <MoneyField
          label={t('notice-buyout.basic')}
          placeholder={t('ui.money.placeholderMonthly')}
          value={draft.monthlyBasic}
          onChange={(v) => {
            set({ monthlyBasic: v })
            rememberCurrentJob({ monthlyBasic: v })
          }}
        />
        <MoneyField
          label={t('notice-buyout.gross')}
          placeholder={t('ui.money.placeholderMonthly')}
          value={draft.monthlyGross}
          onChange={(v) => {
            set({ monthlyGross: v })
            rememberCurrentJob({ monthlyGross: v })
          }}
        />
        <p className="text-xs leading-snug text-ink-faint">{t('ui.currentJob')}</p>
      </Card>
      <SeeAlso from="notice-buyout" to="buyout-ask" className="lg:order-last lg:col-start-2" />
      <NextStep className="lg:order-last lg:col-start-2" from="notice-buyout" />
    </div>
  )
}

/**
 * Works unserved days out from dates, so nobody counts on a calendar. The
 * resignation date seeds from the notice tracker (the date you did resign on),
 * else the plan's; the notice period from the current-job record, else the
 * tracker. Its own three fields are not saved. Only "Use" writes, and only the
 * unserved days the tool already keeps.
 */
function FromDates({ onUse, onLwd }: { onUse: (days: number) => void; onLwd: (shown: boolean) => void }) {
  const t = useT()
  const { lang } = useLang()
  const [resignDate, setResignDate] = useState('')
  const [noticeDays, setNoticeDays] = useState(NaN)
  const [leaveOn, setLeaveOn] = useState('')

  useEffect(() => {
    const tracker = readJson<{ resignDate?: unknown; noticePeriodDays?: unknown } | null>('switchkarle.notice.v1', null)
    const resign = typeof tracker?.resignDate === 'string' && tracker.resignDate ? tracker.resignDate : loadPlanDates().resignDate
    if (resign) setResignDate(resign)
    const days = loadCurrentJob().noticePeriodDays ?? tracker?.noticePeriodDays
    if (typeof days === 'number' && Number.isInteger(days) && days > 0) setNoticeDays(days)
  }, [])

  const r = unservedFromDates(resignDate, noticeDays, leaveOn)
  const shown = r.status === 'ok' || r.status === 'after-notice'
  useEffect(() => onLwd(shown), [shown, onLwd])
  const date = (iso: string) => formatLongDate(iso, lang)

  return (
    <Details summary={t('notice-buyout.fromDates.toggle')}>
      <div data-from-dates className="space-y-3">
        <DateField label={t('notice-buyout.fromDates.resign')} value={resignDate} onChange={setResignDate} />
        <NumberField
          integer
          allowBlank
          label={t('notice-buyout.fromDates.notice')}
          suffix={t('unit.days')}
          value={noticeDays}
          onChange={setNoticeDays}
        />
        <DateField label={t('notice-buyout.fromDates.leaveOn')} value={leaveOn} onChange={setLeaveOn} />
        {r.status === 'ok' && (
          <div className="space-y-2">
            <p className="tnum text-[14px] leading-relaxed" aria-live="polite">
              {t(r.unservedDays === 1 ? 'notice-buyout.fromDates.resultOne' : 'notice-buyout.fromDates.result', {
                lwd: date(r.lastWorkingDay),
                leave: date(leaveOn),
                days: r.unservedDays,
              })}
            </p>
            <Button size="sm" onClick={() => onUse(r.unservedDays)}>
              {t(r.unservedDays === 1 ? 'notice-buyout.fromDates.useOne' : 'notice-buyout.fromDates.use', { days: r.unservedDays })}
            </Button>
          </div>
        )}
        {r.status === 'after-notice' && (
          <p className="text-[14px] leading-relaxed" aria-live="polite">
            {t('notice-buyout.fromDates.afterNotice', { lwd: date(r.lastWorkingDay) })}
          </p>
        )}
        {r.status === 'before-resignation' && (
          <p className="text-[14px] leading-relaxed text-amberflag" aria-live="polite">
            {t('notice-buyout.fromDates.beforeResign')}
          </p>
        )}
        <p className="text-xs leading-snug text-ink-faint">{t('notice-buyout.fromDates.howCounted')}</p>
      </div>
    </Details>
  )
}
