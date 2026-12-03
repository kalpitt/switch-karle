import { useEffect, useMemo, useState } from 'react'
import { quietGlyphs } from '../../components/quietGlyphs'
import type { OfferInput, StateCode } from '../../engine/types'
import { STATE_NAMES } from '../../engine/professionalTax'
import { realHike } from '../../engine/hike'
import { formatINR, formatLPA } from '../../engine/format'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import {
  Card,
  ResultHeading,
  CompareBars,
  Disclaimer,
  InheritNote,
  Ledger,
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
import { offerSources, ptSourceId, TOOL_SOURCES } from '../../data/sources'
import { DEFAULT_OFFER, hasSavedOffer, loadOffer } from '../../data/defaults'
import { readJson, writeJson } from '../../lib/storage'
import { useT, useLang, type Lang } from '../../i18n'
import { withLang } from '../../lib/langPath'

const STORAGE_KEY = 'switchkarle.hike.v1' as const

interface Draft {
  currentCtc: number
  currentVariable: number
  currentState: StateCode
  nextCtc: number
  nextVariable: number
  nextState: StateCode
  /**
   * The new offer's basic as a percent of CTC. Without it the new CTC gets
   * modelled with the current employer's stuffing, which is the thing this
   * tool exists to expose.
   */
  nextBasicPercent: number
  haircut: boolean
}

/**
 * An offer saved in the Decoder is the visitor's own: it fills the new offer.
 * Nothing is invented for the current job (PRODUCT rule 1, 2026-12-03).
 */
function fromDecoder(): Draft {
  if (!hasSavedOffer()) return skeleton()
  const o = loadOffer()
  return {
    ...skeleton(),
    nextCtc: o.ctcAnnual,
    nextVariable: o.variableAnnual,
    currentState: o.state,
    nextState: o.state,
    nextBasicPercent: o.basicPercent,
  }
}

/** Both CTCs empty and no bonus: the stated assumptions (state, basic share) at their defaults. */
function skeleton(): Draft {
  return {
    currentCtc: 0,
    currentVariable: 0,
    currentState: DEFAULT_OFFER.state,
    nextCtc: 0,
    nextVariable: 0,
    nextState: DEFAULT_OFFER.state,
    nextBasicPercent: DEFAULT_OFFER.basicPercent,
    haircut: false,
  }
}

function asOffer(
  ctc: number,
  variable: number,
  state: StateCode,
  template: OfferInput,
  kind: 'current' | 'next',
  basicPercent?: number,
): OfferInput {
  const offer: OfferInput = { ...template, ctcAnnual: ctc, variableAnnual: variable, state }
  if (kind === 'next') {
    return {
      ...offer,
      basicPercent: basicPercent ?? offer.basicPercent,
      joiningBonus: undefined,
      old: {
        rentPaidMonthly: 0,
        metro: false,
        deduction80CExtra: 0,
        deduction80D: 0,
      },
    }
  }
  return offer
}

export default function RealHikeTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="real-hike">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const { lang } = useLang()
  const [draft, setDraft] = useState<Draft>(skeleton)
  const [template, setTemplate] = useState<OfferInput>(DEFAULT_OFFER)
  const [hydrated, setHydrated] = useState(false)
  /** The basic and PF split come from an offer the visitor saved in the Decoder, not our defaults. */
  const [inherits, setInherits] = useState(false)

  useEffect(() => {
    setInherits(hasSavedOffer())
    const offer = loadOffer()
    setTemplate(offer)
    const saved = readJson<Draft | null>(STORAGE_KEY, null)
    setDraft(saved ?? fromDecoder())
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    writeJson(STORAGE_KEY, draft)
  }, [draft, hydrated])

  const { result, floor } = useMemo(() => {
    const current = asOffer(draft.currentCtc, draft.currentVariable, draft.currentState, template, 'current')
    const next = asOffer(draft.nextCtc, draft.nextVariable, draft.nextState, template, 'next', draft.nextBasicPercent)
    // The honest floor (round 3): the same two jobs with no bonus paid at all,
    // so no payout percentage has to be invented for it.
    const none = realHike({ current, next, variablePayout: 0 })
    return {
      result: realHike({ current, next, variablePayout: draft.haircut ? 0.7 : 1 }),
      floor: Math.round(none.nextRunRateMonthly - none.currentRunRateMonthly),
    }
  }, [draft, template])

  // Both CTCs typed: before that there is no answer to show (PRODUCT rule 1).
  const waiting = !(draft.currentCtc > 0 && draft.nextCtc > 0)
  const asking = useAsking(waiting, hydrated)
  const paper = Math.round(result.ctcHikePct)
  const bank = Math.round(result.inHandHikePct)
  // Rupees a month first (persona review, 2026-11-28): "how much more a month?"
  // is the question; the percentages sit under it.
  const monthly = Math.round(result.nextRunRateMonthly - result.currentRunRateMonthly)
  const up = monthly >= 0
  const verdict = up
    ? t('real-hike.verdict', { more: formatINR(monthly), bank, paper })
    : t('real-hike.verdict.less', { less: formatINR(-monthly), bank: Math.abs(bank), paper })
  // What the monthly figure does with the bonus, in rupees (round 3): said only
  // while the bonus counts in full; the 70% toggle has its own note below.
  const hasCurrentBonus = draft.currentVariable > 0
  const hasNextBonus = draft.nextVariable > 0
  const bonusLine = draft.haircut
    ? null
    : hasCurrentBonus && hasNextBonus
      ? t('real-hike.bonus.both', { current: formatINR(draft.currentVariable), next: formatINR(draft.nextVariable) })
      : hasNextBonus
        ? t('real-hike.bonus.newOnly', { next: formatINR(draft.nextVariable) })
        : hasCurrentBonus
          ? t('real-hike.bonus.currentOnly', { current: formatINR(draft.currentVariable) })
          : null
  const floorLine =
    (hasCurrentBonus || hasNextBonus) && floor !== 0
      ? t(floor > 0 ? 'real-hike.floor.more' : 'real-hike.floor.less', { amount: formatINR(Math.abs(floor)) })
      : null
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))
  const states = (Object.keys(STATE_NAMES) as StateCode[]).map((s) => ({
    value: s,
    label: t(`state.${s}`),
  }))

  const copyText = [
    verdict,
    ...(bonusLine != null ? [bonusLine] : []),
    ...(floorLine != null ? [floorLine] : []),
    `${t('real-hike.row.bank')}: ${formatINR(result.currentRunRateMonthly)} → ${formatINR(result.nextRunRateMonthly)} (${bank}%)`,
    `${t('real-hike.row.paper')}: ${formatLPA(result.currentCtc)} → ${formatLPA(result.nextCtc)} (${paper}%)`,
    t('ui.disclaimer'),
  ].join('\n')

  return (
    <div data-tool="real-hike" data-asking={asking ? '' : undefined} className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <ResultHero
          waiting={waiting ? t('wait.real-hike') : undefined}
          label={t(up ? 'hero.real-hike' : 'hero.real-hike.less')}
          value={`${up ? '+' : '−'}${formatINR(Math.abs(monthly))}`}
          delta={{ text: t('hero.real-hike.paper', { bank, paper }), tone: bank < paper ? 'loss' : 'gain' }}
          verdict={verdict}
          tone={bank < paper ? 'amber' : 'leaf'}
        >
          {(bonusLine != null || floorLine != null) && (
            <div data-bonus-lines className="space-y-1 text-[14px] leading-relaxed text-ink-soft">
              {bonusLine != null && <p>{bonusLine}</p>}
              {floorLine != null && <p>{floorLine}</p>}
            </div>
          )}
          <CompareBars
            rows={[
              { label: t('real-hike.row.paper'), display: `${paper}%`, value: paper },
              { label: t('real-hike.row.bank'), display: `${bank}%`, value: bank, strong: true },
            ]}
          />
          <Receipt
            ids={[
              ...offerSources(TOOL_SOURCES['real-hike'], template.gratuityInCtc),
              ptSourceId(draft.currentState),
              ptSourceId(draft.nextState),
            ]}
          />
        </ResultHero>
        {!waiting && (
        <Card className="space-y-2">
          <Ledger
            rows={[
              {
                label: t('real-hike.row.bank'),
                value: `${formatINR(result.currentRunRateMonthly)} → ${formatINR(result.nextRunRateMonthly)}`,
                strong: true,
              },
              { label: t('real-hike.row.paper'), value: `${formatLPA(result.currentCtc)} → ${formatLPA(result.nextCtc)}` },
            ]}
          />
          {result.joiningBonusExcluded && <p className="text-[14px] leading-relaxed text-ink-soft">{t('real-hike.bonusNote')}</p>}
          {result.regimeFlip && <p className="text-[14px] leading-relaxed text-amberflag">{t('real-hike.regimeFlip')}</p>}
          {result.haircutApplied && <p className="text-[14px] leading-relaxed text-ink-soft">{t('real-hike.haircutNote')}</p>}
        </Card>
        )}
        {!waiting && (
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
        <h2 className="text-[18px] font-semibold leading-snug">{quietGlyphs(t('real-hike.formTitle'))}</h2>
        <PrivacyLine />
        <MoneyField label={t('real-hike.currentCtc')} hint={t('real-hike.currentCtcHint')} placeholder={t('ui.money.placeholder')} value={draft.currentCtc} onChange={(v) => set({ currentCtc: v })} />
        <MoneyField
          label={t('real-hike.currentVariable')} hint={t('real-hike.currentVariableHint')}
          placeholder={t('ui.money.placeholder')}
          value={draft.currentVariable}
          onChange={(v) => set({ currentVariable: v })}
        />
        <Select label={t('real-hike.currentState')} value={draft.currentState} onChange={(v) => set({ currentState: v })} options={states} />
        <MoneyField label={t('real-hike.nextCtc')} hint={t('real-hike.nextCtcHint')} placeholder={t('ui.money.placeholder')} value={draft.nextCtc} onChange={(v) => set({ nextCtc: v })} />
        <MoneyField
          label={t('real-hike.nextVariable')} hint={t('real-hike.nextVariableHint')}
          placeholder={t('ui.money.placeholder')}
          value={draft.nextVariable}
          onChange={(v) => set({ nextVariable: v })}
        />
        <Select label={t('real-hike.nextState')} value={draft.nextState} onChange={(v) => set({ nextState: v })} options={states} />
        <NumberField
          label={t('real-hike.nextBasic')}
          hint={t('real-hike.nextBasicHint')}
          suffix="%"
          max={100}
          value={draft.nextBasicPercent}
          onChange={(v) => set({ nextBasicPercent: Math.min(100, v) })}
        />
        <Toggle
          label={t('real-hike.haircut')}
          hint={t('real-hike.haircutHint')}
          checked={draft.haircut}
          onChange={(v) => set({ haircut: v })}
        />
        {inherits && <InheritNote text={t('ui.inherit')} linkLabel={t('ui.inheritLink')} href={withLang(lang, 'decoder')} />}
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="real-hike" />
    </div>
  )
}
