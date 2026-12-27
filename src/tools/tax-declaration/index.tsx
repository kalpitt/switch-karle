import { useEffect, useMemo, useState } from 'react'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import {
  Card,
  ResultHeading,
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
import { taxDeclaration } from '../../engine/taxDeclaration'
import { formatINR } from '../../engine/format'
import { STATE_NAMES } from '../../engine/professionalTax'
import type { OfferInput, StateCode } from '../../engine/types'
import { BLANK_OFFER, DEFAULT_OFFER, hasSavedOffer, loadOffer, offerAtCtc } from '../../data/defaults'
import { readJson, writeJson } from '../../lib/storage'
import { cityChoicesFor, cityFromLegacyMetro, cityOnStateChange, isHraMetro, normaliseCity, type CityChoice } from '../../engine/city'
import { withLang } from '../../lib/langPath'
import { useLang, useT, type Lang } from '../../i18n'

const STORAGE_KEY = 'switchkarle.tax-declaration.v1' as const

/** What the visitor typed on this page, kept once they change any of it here (2026-12-26). */
interface Entries {
  ctcAnnual: number
  basicPercent: number
  rentPaidMonthly: number
  state: StateCode
  city: CityChoice
}

interface Draft {
  claimingHra: boolean
  extra80C: boolean
  /** Absent until something is changed on this page: until then the Decoder's saved offer fills in. */
  entries?: Entries
}

const DEFAULT: Draft = { claimingHra: true, extra80C: false }

const EMPTY_OLD = { rentPaidMonthly: 0, metro: false, deduction80CExtra: 0, deduction80D: 0 }

function validEntries(e: Entries | undefined): e is Entries {
  return !!e && Number.isFinite(e.ctcAnnual) && Number.isFinite(e.basicPercent) && Number.isFinite(e.rentPaidMonthly) && e.state in STATE_NAMES
}

function withEntries(o: OfferInput, e: Entries): OfferInput {
  const city = normaliseCity(e.state, e.city)
  return {
    ...o,
    ctcAnnual: e.ctcAnnual,
    basicPercent: e.basicPercent,
    state: e.state,
    city,
    old: { ...(o.old ?? EMPTY_OLD), rentPaidMonthly: e.rentPaidMonthly, metro: isHraMetro(e.state, city) },
  }
}

export default function TaxDeclarationTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="tax-declaration">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const { lang } = useLang()
  const [draft, setDraft] = useState<Draft>(DEFAULT)
  const [offer, setOffer] = useState<OfferInput>(BLANK_OFFER)
  // The offer saved in the Decoder, as loaded: its bonus belongs to its own CTC only.
  const [savedCtc, setSavedCtc] = useState(0)
  const [hydrated, setHydrated] = useState(false)
  // True once the visitor changes a figure here (or did on an earlier visit): only then are this
  // page's own entries saved, so opening it never copies the Decoder's offer into a second key.
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    // Only an offer the visitor saved in the Decoder, or what they typed here, fills in (PRODUCT rule 1, 2026-12-03).
    const base = hasSavedOffer() ? loadOffer() : BLANK_OFFER
    const saved = readJson<Draft>(STORAGE_KEY, DEFAULT)
    const entries = validEntries(saved.entries) ? saved.entries : undefined
    setOffer(entries ? withEntries(base, entries) : base)
    // The Decoder's own CTC: its bonus is kept only at that CTC (#236).
    setSavedCtc(base.ctcAnnual)
    setDraft({ claimingHra: saved.claimingHra ?? DEFAULT.claimingHra, extra80C: saved.extra80C ?? DEFAULT.extra80C })
    setTouched(!!entries)
    setHydrated(true)
  }, [])
  const editOffer = (next: (o: OfferInput) => OfferInput) => {
    setTouched(true)
    setOffer(next)
  }

  // Nothing typed yet: computed on the default offer so the code below has numbers, but none is shown.
  const result = useMemo(
    // A CTC typed here other than the saved one keeps none of the saved bonus (as in #228).
    () => taxDeclaration({ offer: offer.ctcAnnual > 0 ? offerAtCtc({ ...offer, ctcAnnual: savedCtc }, offer.ctcAnnual) : DEFAULT_OFFER, ...draft }),
    [offer, draft, savedCtc],
  )
  /** Untouched fixture on first paint = worked example. The money comes from
   *  the Decoder's offer, so both it and the toggles have to be untouched. */
  // PRODUCT rule 1 (2026-12-03): no answer until the visitor's own facts are in.
  const waiting = !(offer.ctcAnnual > 0)
  const asking = useAsking(waiting, hydrated)
  const verdict = t(result.recommendedRegime === 'new' ? 'tax-declaration.verdict.new' : 'tax-declaration.verdict.old')
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))
  const old = offer.old ?? EMPTY_OLD
  // Offers saved before the city field only carry the metro on/off answer.
  const city = offer.city !== undefined ? normaliseCity(offer.state, offer.city) : cityFromLegacyMetro(offer.state, old.metro)
  const setCity = (state: StateCode, next: CityChoice) =>
    editOffer((o) => ({ ...o, state, city: next, old: { ...(o.old ?? EMPTY_OLD), metro: isHraMetro(state, next) } }))
  useEffect(() => {
    if (!hydrated) return
    // The page said it saves what is typed; until 2026-12-26 only the two switches were kept.
    const entries: Entries | undefined = touched
      ? { ctcAnnual: offer.ctcAnnual, basicPercent: offer.basicPercent, rentPaidMonthly: old.rentPaidMonthly, state: offer.state, city }
      : undefined
    writeJson(STORAGE_KEY, entries ? { ...draft, entries } : draft)
  }, [draft, hydrated, touched, offer.ctcAnnual, offer.basicPercent, old.rentPaidMonthly, offer.state, city])
  const states = (Object.keys(STATE_NAMES) as StateCode[]).map((s) => ({ value: s, label: t(`state.${s}`) }))

  const copyText = [
    verdict,
    t('tax-declaration.hraRow', { amount: formatINR(result.hraExemptionAnnual) }),
    ...result.proofIds.map((id) => t(`tax-declaration.proof.${id}`)),
    t('ui.disclaimer'),
  ].join('\n')

  return (
    <div data-tool="tax-declaration" data-asking={asking ? '' : undefined} className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <ResultHero
          waiting={waiting ? t('wait.tax-declaration') : undefined}
          label={t('hero.tax-declaration')}
          value={t(`regime.${result.recommendedRegime}`)}
          verdict={verdict}
          tone={result.recommendedRegime === 'new' ? 'leaf' : 'amber'}
        >
          <Receipt ids={[...TOOL_SOURCES['tax-declaration'], ptSourceId(offer.state)]} />
        </ResultHero>
        {!waiting && (
        <>
        <Card className="space-y-2">
          <p className="tnum text-[13px]">{t('tax-declaration.hraRow', { amount: formatINR(result.hraExemptionAnnual) })}</p>
          {result.recommendedRegime === 'new' && <p className="text-[14px] leading-relaxed text-ink-soft">{t('tax-declaration.hraUseless')}</p>}
          <h3 className="pt-2 text-[15px] font-semibold">{t('tax-declaration.proofs')}</h3>
          {result.proofIds.map((id) => (
            <p key={id} className="text-[14px] leading-relaxed text-ink-soft">
              {t(`tax-declaration.proof.${id}`)}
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
        <h2 className="text-[18px] font-semibold leading-snug">{t('tax-declaration.formTitle')}</h2>
        <PrivacyLine />
        <p className="text-[14px] leading-relaxed text-ink-soft">{t('tax-declaration.profileHint')}</p>
        <p className="text-[13px]">
          <a href={withLang(lang, 'decoder')} className="font-semibold underline">
            {t('tax-declaration.openDecoder')}
          </a>
        </p>
        <MoneyField
          label={t('tax-declaration.ctc')}
          placeholder={t('ui.money.placeholder')}
          value={offer.ctcAnnual}
          onChange={(v) => editOffer((o) => ({ ...o, ctcAnnual: v }))}
        />
        <NumberField
          label={t('tax-declaration.basic')}
          value={offer.basicPercent}
          suffix="%"
          max={100}
          onChange={(v) => editOffer((o) => ({ ...o, basicPercent: v }))}
        />
        <MoneyField
          label={t('tax-declaration.rent')}
          value={old.rentPaidMonthly}
          onChange={(v) => editOffer((o) => ({ ...o, old: { ...(o.old ?? EMPTY_OLD), rentPaidMonthly: v } }))}
        />
        <Select
          label={t('tax-declaration.state')}
          value={offer.state}
          onChange={(v) => setCity(v, cityOnStateChange(v, city))}
          options={states}
        />
        {/* Without a city the rent limb was always 40% of basic, Bengaluru included (Rule 279(1)(c)). */}
        <Select
          label={t('city.label')}
          hint={t('city.hint')}
          value={city}
          onChange={(v) => setCity(offer.state, v)}
          options={cityChoicesFor(offer.state).map((c) => ({
            value: c,
            label: c === 'other' ? t('city.other', { state: t(`state.${offer.state}`) }) : t(`city.${c}`),
          }))}
        />
        <Toggle
          label={t('tax-declaration.hra')}
          hint={t('tax-declaration.hraHint')}
          checked={draft.claimingHra}
          onChange={(v) => set({ claimingHra: v })}
        />
        <Toggle label={t('tax-declaration.80c')} checked={draft.extra80C} onChange={(v) => set({ extra80C: v })} />
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="tax-declaration" />
    </div>
  )
}
