import { useEffect, useMemo, useState } from 'react'
import type { OfferInput } from '../../engine/types'
import { decodeOffer } from '../../engine/salary'
import { bonusClawback } from '../../engine/clawback'
import { addMonths, monthsBetween } from '../../engine/dates'
import { todayIso } from '../../lib/today'
import { formatINR } from '../../engine/format'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import {
  Card,
  ResultHeading,
  DateField,
  Disclaimer,
  MoneyField,
  NumberField,
  Receipt,
  ResultHero,
  Select,
  ShareRow,
  Toggle,
  useAsking,
} from '../../components/ui'
import { PrivacyLine } from '../../components/PrivacyLine'
import { ptSourceId, TOOL_SOURCES } from '../../data/sources'
import { DEFAULT_OFFER, hasSavedOffer, loadOffer } from '../../data/defaults'
import { readJson, writeJson } from '../../lib/storage'
import { useT, type Lang } from '../../i18n'

const STORAGE_KEY = 'switchkarle.clawback.v1' as const

interface Draft {
  amount: number
  clawbackMonths: number
  /** The day the bonus actually hit the account — the window runs from here. */
  creditDate: string
  /** Planned last working day. Months served is the gap, not a whole-month count. */
  plannedLwd: string
  noticePeriodDays: number
  netWording: boolean
  /** Taxable income without the bonus. Seeded from the Decoder, editable here. */
  taxableIncome: number
  regime: 'new' | 'old'
}

/** A v1 draft, before the tool asked for dates. */
type LegacyDraft = Partial<Draft> & { plannedTenureMonths?: number }

/**
 * Only what the visitor saved in the Decoder fills in; the rest starts empty
 * (PRODUCT rule 1, 2026-12-03). Without a saved offer, nothing is assumed.
 */
function draftFrom(offer: OfferInput | null): Draft {
  if (!offer) {
    return {
      amount: 0,
      clawbackMonths: NaN,
      creditDate: '',
      plannedLwd: '',
      noticePeriodDays: NaN,
      netWording: true,
      taxableIncome: 0,
      regime: 'new',
    }
  }
  const b = decodeOffer(offer)
  return {
    amount: offer.joiningBonus?.amount ?? 0,
    clawbackMonths: offer.joiningBonus?.clawbackMonths ?? NaN,
    creditDate: '',
    plannedLwd: '',
    noticePeriodDays: offer.noticePeriodDays,
    netWording: true,
    taxableIncome: b.recommendedRegime === 'new' ? b.newRegime.taxableIncome : b.oldRegime.taxableIncome,
    regime: b.recommendedRegime,
  }
}

/** Figures for the hidden computation while nothing is typed; never shown. */
const PLACEHOLDER: Pick<Draft, 'amount' | 'clawbackMonths' | 'creditDate' | 'plannedLwd' | 'noticePeriodDays' | 'taxableIncome'> = {
  amount: 1,
  clawbackMonths: 12,
  creditDate: '2026-01-01',
  plannedLwd: '2026-07-01',
  noticePeriodDays: 30,
  taxableIncome: 1,
}

/** v1 stored whole months. Re-express that as a last working day and keep the draft. */
function migrate(saved: LegacyDraft | null, base: Draft): Draft | null {
  if (!saved) return null
  if (typeof saved.creditDate === 'string' && typeof saved.plannedLwd === 'string') {
    return { ...base, ...saved } as Draft
  }
  if (typeof saved.plannedTenureMonths !== 'number') return null
  const { plannedTenureMonths, ...rest } = saved
  return {
    ...base,
    ...rest,
    // A v1 draft had no credit date: count from today, as v1 did.
    creditDate: base.creditDate || todayIso(),
    plannedLwd: addMonths(base.creditDate || todayIso(), Math.max(0, Math.round(plannedTenureMonths))),
  }
}

/** Months served between the two dates; a half-filled pair reads as zero. */
function monthsServed(draft: Draft): number {
  try {
    return Math.max(0, monthsBetween(draft.creditDate, draft.plannedLwd))
  } catch {
    return 0
  }
}

export default function BonusClawbackTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="bonus-clawback">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const [draft, setDraft] = useState<Draft>(() => draftFrom(null))
  const [hydrated, setHydrated] = useState(false)
  // The seeded taxable income comes from the Decoder, which takes off the
  // state's professional tax in the old regime, so its source is named (TR2-05).
  const [ptId, setPtId] = useState(() => ptSourceId(DEFAULT_OFFER.state))

  useEffect(() => {
    const offer = loadOffer()
    setPtId(ptSourceId(offer.state))
    const base = draftFrom(hasSavedOffer() ? offer : null)
    setDraft(migrate(readJson<LegacyDraft | null>(STORAGE_KEY, null), base) ?? base)
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    writeJson(STORAGE_KEY, draft)
  }, [draft, hydrated])

  const filled =
    draft.amount > 0 &&
    draft.clawbackMonths > 0 &&
    !!draft.creditDate &&
    !!draft.plannedLwd &&
    draft.noticePeriodDays >= 0 &&
    draft.taxableIncome > 0
  const safe: Draft = filled ? draft : { ...draft, ...PLACEHOLDER }
  const served = monthsServed(safe)
  const result = useMemo(
    () =>
      bonusClawback({
        amount: safe.amount,
        clawbackMonths: safe.clawbackMonths,
        plannedTenureMonths: monthsServed(safe),
        taxableIncome: safe.taxableIncome,
        regime: safe.regime,
        noticePeriodDays: safe.noticePeriodDays,
      }),
    [draft, filled],
  )
  // PRODUCT rule 1 (2026-12-03): no answer until the visitor's own facts are in.
  const waiting = !filled
  const asking = useAsking(waiting, hydrated)
  const tone = result.effectiveValueAtPlanned < 0 ? 'alarm' : result.repaymentIfLeaveAtPlanned > 0 ? 'amber' : 'leaf'
  const verdict = draft.netWording
    ? result.effectiveValueAtPlanned < 0
      ? t('bonus-clawback.verdict.netLoss', {
          net: formatINR(result.netReceived),
          repay: formatINR(result.repaymentIfLeaveAtPlanned),
          loss: formatINR(-result.effectiveValueAtPlanned),
        })
      : t('bonus-clawback.verdict.net', {
          net: formatINR(result.netReceived),
          repay: formatINR(result.repaymentIfLeaveAtPlanned),
          keep: formatINR(result.effectiveValueAtPlanned),
        })
    : t('bonus-clawback.verdict.gross', {
        gross: formatINR(draft.amount),
        repay: formatINR(result.repaymentIfLeaveAtPlanned),
      })
  const servedLine = t('bonus-clawback.served', {
    // Rounded down: 11.97 months must not read as "12.0" beside a full repayment.
    months: (Math.floor(served * 10) / 10).toFixed(1),
    window: draft.clawbackMonths,
  })

  const copyText = [
    verdict,
    servedLine,
    t('bonus-clawback.tax', { amount: formatINR(result.taxOnBonus) }),
    t('bonus-clawback.marginal', { pct: Math.round(result.effectiveRate * 100) }),
    t('ui.disclaimer'),
  ].join('\n')

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))
  const wanted = new Set([0, Math.min(Math.floor(served), draft.clawbackMonths), draft.clawbackMonths])
  const sample = result.curve.filter((p) => wanted.has(p.exitMonth))

  return (
    <div data-tool="bonus-clawback" data-asking={asking ? '' : undefined} className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <ResultHero
          waiting={waiting ? t('wait.bonus-clawback') : undefined}
          label={t('hero.bonus-clawback')}
          value={formatINR(result.repaymentIfLeaveAtPlanned)}
          verdict={verdict}
          tone={tone}
        >
          <Receipt ids={[...TOOL_SOURCES['bonus-clawback'], ptId]} />
        </ResultHero>
        {!waiting && (
        <>
        <Card className="space-y-2">
          <p className="tnum text-[13px] font-semibold">{servedLine}</p>
          <p className="tnum text-[13px]">{t('bonus-clawback.tax', { amount: formatINR(result.taxOnBonus) })}</p>
          <p className="tnum text-[13px]">{t('bonus-clawback.marginal', { pct: Math.round(result.effectiveRate * 100) })}</p>
          {result.noticeWouldCoverClawback && <p className="text-[14px] leading-relaxed text-amberflag">{t('bonus-clawback.noticeOverlap')}</p>}
          <p className="text-[14px] leading-relaxed text-ink-soft">{t('bonus-clawback.allOrNothing')}</p>
          <p className="text-[14px] leading-relaxed text-ink-soft">{t('bonus-clawback.taxRecovery')}</p>
        </Card>
        <Card>
          <h3 className="mb-2 text-[15px] font-semibold">{t('bonus-clawback.curve')}</h3>
          {sample.map((p) => (
            <p key={p.exitMonth} className="tnum flex justify-between text-[13px]">
              <span>{t('bonus-clawback.point', { month: p.exitMonth })}</span>
              <span>
                {t('bonus-clawback.repay')}: {formatINR(p.repayGross)} · {t('bonus-clawback.keep')}: {formatINR(p.netIfExit)}
              </span>
            </p>
          ))}
        </Card>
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
        <Disclaimer>{t('ui.disclaimer')}</Disclaimer>
      </div>

      <Card className="space-y-3 lg:row-span-2 lg:sticky lg:top-20">
        <h2 className="text-[18px] font-semibold leading-snug">{t('bonus-clawback.formTitle')}</h2>
        <PrivacyLine />
        <MoneyField label={t('bonus-clawback.amount')} placeholder={t('ui.money.placeholder')} value={draft.amount} onChange={(v) => set({ amount: v })} />
        <NumberField
          integer
          allowBlank
          placeholder={t('ui.eg', { v: 12 })}
          label={t('bonus-clawback.window')}
          suffix={t('unit.months')}
          value={draft.clawbackMonths}
          onChange={(v) => set({ clawbackMonths: v })}
        />
        <DateField
          label={t('bonus-clawback.creditDate')}
          hint={t('bonus-clawback.creditDateHint')}
          value={draft.creditDate}
          onChange={(v) => set({ creditDate: v })}
        />
        <DateField
          label={t('bonus-clawback.plannedLwd')}
          hint={t('bonus-clawback.plannedLwdHint')}
          value={draft.plannedLwd}
          onChange={(v) => set({ plannedLwd: v })}
        />
        <NumberField
          integer
          allowBlank
          placeholder={t('ui.eg', { v: 60 })}
          label={t('bonus-clawback.notice')}
          suffix={t('unit.days')}
          value={draft.noticePeriodDays}
          onChange={(v) => set({ noticePeriodDays: v })}
        />
        <MoneyField
          label={t('bonus-clawback.taxableIncome')}
          hint={t('bonus-clawback.taxableIncomeHint')}
          placeholder={t('ui.money.placeholder')}
          value={draft.taxableIncome}
          onChange={(v) => set({ taxableIncome: v })}
        />
        <Select
          label={t('bonus-clawback.regime')}
          value={draft.regime}
          onChange={(v) => set({ regime: v })}
          options={[
            { value: 'new', label: t('regime.new') },
            { value: 'old', label: t('regime.old') },
          ]}
        />
        <Toggle label={t('bonus-clawback.netMode')} hint={t('bonus-clawback.netModeHint')} checked={draft.netWording} onChange={(v) => set({ netWording: v })} />
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="bonus-clawback" />
    </div>
  )
}
