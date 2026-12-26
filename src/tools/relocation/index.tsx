import { useEffect, useMemo, useState } from 'react'
import type { OfferInput, StateCode } from '../../engine/types'
import { STATE_NAMES } from '../../engine/professionalTax'
import { cityChoicesFor, cityFromLegacyMetro, cityOnStateChange, isHraMetro, normaliseCity, type CityChoice } from '../../engine/city'
import { relocationDelta } from '../../engine/relocation'
import { formatINR } from '../../engine/format'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import {
  Card,
  ResultHeading,
  Disclaimer,
  InheritNote,
  Ledger,
  MoneyField,
  Receipt,
  ResultHero,
  Select,
  ShareRow,
  useAsking,
} from '../../components/ui'
import { PrivacyLine } from '../../components/PrivacyLine'
import { ptSourceId, TOOL_SOURCES } from '../../data/sources'
import { BLANK_OFFER, DEFAULT_OFFER, hasSavedOffer, loadOffer, offerAtCtc } from '../../data/defaults'
import { readJson, writeJson } from '../../lib/storage'
import { useT, useLang, type Lang } from '../../i18n'
import { withLang } from '../../lib/langPath'

const STORAGE_KEY = 'switchkarle.relocation.v1' as const

interface Draft {
  ctc: number
  fromState: StateCode
  fromCity: CityChoice
  fromRent: number
  toState: StateCode
  toCity: CityChoice
  toRent: number
}

/** Drafts saved before the city field carried `fromMetro` / `toMetro` instead. */
type SavedDraft = Partial<Draft> & {
  ctc: number
  fromState: StateCode
  toState: StateCode
  fromMetro?: boolean
  toMetro?: boolean
  rentPaidMonthly?: number
}

/** Empty until typed (PRODUCT rule 1, 2026-12-03); the two state pickers need a starting choice. */
const FIXTURE: Draft = {
  ctc: 0,
  fromState: 'KA',
  fromCity: 'bengaluru',
  fromRent: 0,
  toState: 'MH',
  toCity: 'mumbai',
  toRent: 0,
}

/** Only an offer the visitor saved in the Decoder fills in; nothing else is invented. */
function fromDecoder(): Draft {
  if (!hasSavedOffer()) return FIXTURE
  const o = loadOffer()
  const rent = o.old?.rentPaidMonthly ?? 0
  const toState: StateCode = o.state === 'KA' ? 'MH' : 'KA'
  return {
    ctc: o.ctcAnnual,
    fromState: o.state,
    fromCity: o.city !== undefined ? normaliseCity(o.state, o.city) : cityFromLegacyMetro(o.state, o.old?.metro ?? false),
    fromRent: rent,
    toState,
    toCity: cityChoicesFor(toState)[0],
    toRent: rent,
  }
}

function migrateDraft(saved: SavedDraft | null): Draft | null {
  if (!saved) return null
  const shared = typeof saved.rentPaidMonthly === 'number' ? saved.rentPaidMonthly : 40_000
  return {
    ctc: saved.ctc,
    fromState: saved.fromState,
    fromCity:
      saved.fromCity !== undefined
        ? normaliseCity(saved.fromState, saved.fromCity)
        : cityFromLegacyMetro(saved.fromState, saved.fromMetro ?? false),
    fromRent: typeof saved.fromRent === 'number' ? saved.fromRent : shared,
    toState: saved.toState,
    toCity:
      saved.toCity !== undefined
        ? normaliseCity(saved.toState, saved.toCity)
        : cityFromLegacyMetro(saved.toState, saved.toMetro ?? false),
    toRent: typeof saved.toRent === 'number' ? saved.toRent : shared,
  }
}

export default function RelocationTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="relocation">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const { lang } = useLang()
  const [draft, setDraft] = useState<Draft>(FIXTURE)
  const [template, setTemplate] = useState<OfferInput>(BLANK_OFFER)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    // Nothing saved: no bonus, never the sample offer's (it took a bonus nobody typed off the pay).
    setTemplate(hasSavedOffer() ? loadOffer() : BLANK_OFFER)
    const saved = readJson<SavedDraft | null>(STORAGE_KEY, null)
    setDraft(migrateDraft(saved) ?? fromDecoder())
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    writeJson(STORAGE_KEY, draft)
  }, [draft, hydrated])

  const fromOffer: OfferInput = useMemo(
    () => ({
      // Nothing typed yet: computed on the placeholder offer so the code below has numbers, but none is shown.
      // A CTC other than the saved offer's keeps its structure, not its bonus.
      ...offerAtCtc(template, draft.ctc > 0 ? draft.ctc : DEFAULT_OFFER.ctcAnnual),
      state: draft.fromState,
      city: draft.fromCity,
      old: {
        rentPaidMonthly: draft.fromRent,
        metro: isHraMetro(draft.fromState, draft.fromCity),
        deduction80CExtra: template.old?.deduction80CExtra ?? 0,
        deduction80D: template.old?.deduction80D ?? 0,
      },
    }),
    [template, draft],
  )

  const result = useMemo(
    () =>
      relocationDelta(fromOffer, {
        state: draft.toState,
        city: draft.toCity,
        rentPaidMonthly: draft.toRent,
      }),
    [fromOffer, draft.toState, draft.toCity, draft.toRent],
  )

  const delta = result.inHandDeltaMonthly
  // PRODUCT rule 1 (2026-12-03): no answer until the visitor's own facts are in.
  const waiting = !(draft.ctc > 0)
  const asking = useAsking(waiting, hydrated)
  const verdict =
    delta === 0
      ? t('relocation.verdict.nil')
      : t('relocation.verdict.delta', {
          amount: formatINR(Math.abs(delta)),
          dir: delta > 0 ? t('relocation.more') : t('relocation.less'),
        })
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))
  const states = (Object.keys(STATE_NAMES) as StateCode[]).map((s) => ({ value: s, label: t(`state.${s}`) }))
  const cities = (state: StateCode) =>
    cityChoicesFor(state).map((c) => ({
      value: c,
      label: c === 'other' ? t('city.other', { state: t(`state.${state}`) }) : t(`city.${c}`),
    }))
  const hraIsDisplayOnly = result.from.recommendedRegime === 'new' && result.to.recommendedRegime === 'new'

  const copyText = [
    verdict,
    `${t('relocation.row.inHand')}: ${formatINR(result.from.inHandMonthly)} → ${formatINR(result.to.inHandMonthly)}/mo`,
    `${t('relocation.row.pt')}: ${formatINR(result.from.professionalTaxAnnual)} → ${formatINR(result.to.professionalTaxAnnual)}/${t('relocation.year')}`,
    `${t('relocation.row.hra')}: ${formatINR(result.hraExemptionFrom)} → ${formatINR(result.hraExemptionTo)}`,
    t('ui.disclaimer'),
  ].join('\n')

  return (
    <div data-tool="relocation" data-asking={asking ? '' : undefined} className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <ResultHero
          waiting={waiting ? t('wait.relocation') : undefined}
          label={t('hero.relocation')}
          value={`${delta > 0 ? '+' : delta < 0 ? '−' : ''}${formatINR(Math.abs(delta))}`}
          unit={t('unit.perMonth')}
          verdict={verdict}
          tone={delta < 0 ? 'amber' : 'leaf'}
        >
          <Receipt ids={[...TOOL_SOURCES['relocation'], ptSourceId(draft.fromState), ptSourceId(draft.toState)]} />
        </ResultHero>
        {!waiting && (
        <>
        <Card className="space-y-2">
          <Ledger
            rows={[
              {
                label: t('relocation.row.inHand'),
                value: `${formatINR(result.from.inHandMonthly)} → ${formatINR(result.to.inHandMonthly)}${t('unit.perMonth')}`,
                strong: true,
              },
              {
                label: t('relocation.row.pt'),
                value: `${formatINR(result.from.professionalTaxAnnual)} → ${formatINR(result.to.professionalTaxAnnual)}/${t('relocation.year')}`,
              },
              { label: t('relocation.row.hra'), value: `${formatINR(result.hraExemptionFrom)} → ${formatINR(result.hraExemptionTo)}` },
            ]}
          />
          {hraIsDisplayOnly && <p className="text-[14px] leading-relaxed text-ink-soft">{t('relocation.hraNewRegime')}</p>}
          <p className="text-[14px] leading-relaxed text-ink-soft">{t('relocation.ptApprox')}</p>
          <p className="text-[14px] leading-relaxed text-ink-soft">{t('relocation.slabsNil')}</p>
          <p className="text-[14px] leading-relaxed text-ink-soft">{t('relocation.noCol')}</p>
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
        <h2 className="text-[18px] font-semibold leading-snug">{t('relocation.formTitle')}</h2>
        <PrivacyLine />
        <MoneyField label={t('decoder.field.ctc.label')} hint={t('decoder.field.ctc.labelHint')} placeholder={t('ui.money.placeholder')} value={draft.ctc} onChange={(v) => set({ ctc: v })} />
        <Select
          label={t('relocation.fromState')}
          value={draft.fromState}
          onChange={(v) => set({ fromState: v, fromCity: cityOnStateChange(v, draft.fromCity) })}
          options={states}
        />
        <Select label={t('relocation.fromCity')} hint={t('relocation.metroHint')} value={draft.fromCity} onChange={(v) => set({ fromCity: v })} options={cities(draft.fromState)} />
        <MoneyField label={t('relocation.fromRent')} hint={t('relocation.rentHint')} value={draft.fromRent} onChange={(v) => set({ fromRent: v })} />
        <Select
          label={t('relocation.toState')}
          value={draft.toState}
          onChange={(v) => set({ toState: v, toCity: cityOnStateChange(v, draft.toCity) })}
          options={states}
        />
        <Select label={t('relocation.toCity')} hint={t('relocation.metroHint')} value={draft.toCity} onChange={(v) => set({ toCity: v })} options={cities(draft.toState)} />
        <MoneyField label={t('relocation.toRent')} hint={t('relocation.rentHint')} value={draft.toRent} onChange={(v) => set({ toRent: v })} />
        <InheritNote text={t('ui.inherit')} linkLabel={t('ui.inheritLink')} href={withLang(lang, 'decoder')} />
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="relocation" />
    </div>
  )
}
