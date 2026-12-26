import { useEffect, useMemo, useState } from 'react'
import { decodeOffer } from '../../engine/salary'
import { formatINR, formatLPA } from '../../engine/format'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { Card, ResultHeading, Disclaimer, InheritNote, MoneyField, ResultHero, ShareRow, Toggle, useAsking } from '../../components/ui'
import { PrivacyLine } from '../../components/PrivacyLine'
import { BLANK_OFFER, loadOffer, hasSavedOffer, offerAtCtc } from '../../data/defaults'
import { readJson, writeJson } from '../../lib/storage'
import { useT, useLang, type Lang } from '../../i18n'
import { withLang } from '../../lib/langPath'

const STORAGE_KEY = 'switchkarle.counter.v1' as const

interface Draft {
  currentCtc: number
  counterCtc: number
  outsideCtc: number
  promisedPromo: boolean
  teamStay: boolean
}

/** Empty until typed (PRODUCT rule 1, 2026-12-03). */
const FIXTURE: Draft = {
  currentCtc: 0,
  counterCtc: 0,
  outsideCtc: 0,
  promisedPromo: false,
  teamStay: false,
}

export default function CounterOfferTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="counter-offer">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const { lang } = useLang()
  const [draft, setDraft] = useState<Draft>(FIXTURE)
  const [hydrated, setHydrated] = useState(false)
  const [template, setTemplate] = useState(BLANK_OFFER)

  useEffect(() => {
    // Nothing saved: no bonus, never the sample offer's (it took a bonus nobody typed off the pay).
    const o = hasSavedOffer() ? loadOffer() : BLANK_OFFER
    setTemplate(o)
    const saved = readJson<Draft | null>(STORAGE_KEY, null)
    // An offer saved in the Decoder is the visitor's own outside offer; nothing else is invented.
    setDraft(saved ?? (hasSavedOffer() ? { ...FIXTURE, outsideCtc: o.ctcAnnual } : FIXTURE))
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    writeJson(STORAGE_KEY, draft)
  }, [draft, hydrated])

  // Each CTC keeps the saved offer's structure; only the saved offer's own CTC keeps its bonus.
  const counter = useMemo(() => decodeOffer(offerAtCtc(template, draft.counterCtc)), [template, draft.counterCtc])
  const outside = useMemo(() => decodeOffer(offerAtCtc(template, draft.outsideCtc)), [template, draft.outsideCtc])
  // PRODUCT rule 1 (2026-12-03): no answer until the visitor's own facts are in.
  const waiting = !(draft.counterCtc > 0 && draft.outsideCtc > 0)
  const asking = useAsking(waiting, hydrated)
  const paperGap = draft.outsideCtc - draft.counterCtc
  const bankGap = outside.inHandMonthly - counter.inHandMonthly
  const verdict =
    paperGap > 0
      ? t('counter-offer.verdict.out', { paper: formatLPA(paperGap), bank: formatINR(bankGap) })
      : t('counter-offer.verdict.in')
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))

  const copyText = [verdict, t('counter-offer.honest'), t('ui.disclaimer')].join('\n')

  return (
    <div data-tool="counter-offer" data-asking={asking ? '' : undefined} className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <ResultHero
          waiting={waiting ? t('wait.counter-offer') : undefined}
          label={t('hero.counter-offer')}
          value={paperGap > 0 ? formatINR(bankGap) : undefined}
          unit={t('unit.perMonth')}
          sub={t('counter-offer.why', { out: formatINR(outside.inHandMonthly), counter: formatINR(counter.inHandMonthly) })}
          verdict={verdict}
          tone={paperGap > 0 ? 'amber' : 'leaf'}
        />
        {!waiting && (
        <>
        <p className="text-[14px] leading-relaxed text-ink-soft">{t('counter-offer.honest')}</p>
        {/* Why a bigger CTC can show ₹0 more: the saved offer's bonus is yearly, not monthly (2026-12-26). */}
        {template.variableAnnual > 0 && (draft.outsideCtc === template.ctcAnnual || draft.counterCtc === template.ctcAnnual) && (
          <p className="text-[14px] leading-relaxed text-ink-soft">
            {t('counter-offer.bonusNote', { ctc: formatLPA(template.ctcAnnual), bonus: formatINR(template.variableAnnual) })}
          </p>
        )}
        {(draft.promisedPromo || draft.teamStay) && (
          <p className="text-[14px] leading-relaxed text-ink-soft">{t('counter-offer.nonRupee')}</p>
        )}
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
        <h2 className="text-[18px] font-semibold leading-snug">{t('counter-offer.formTitle')}</h2>
        <PrivacyLine />
        <MoneyField label={t('counter-offer.current')} placeholder={t('ui.money.placeholder')} value={draft.currentCtc} onChange={(v) => set({ currentCtc: v })} />
        <MoneyField label={t('counter-offer.counter')} placeholder={t('ui.money.placeholder')} value={draft.counterCtc} onChange={(v) => set({ counterCtc: v })} />
        <MoneyField label={t('counter-offer.outside')} placeholder={t('ui.money.placeholder')} value={draft.outsideCtc} onChange={(v) => set({ outsideCtc: v })} />
        <Toggle label={t('counter-offer.promo')} checked={draft.promisedPromo} onChange={(v) => set({ promisedPromo: v })} />
        <Toggle label={t('counter-offer.team')} checked={draft.teamStay} onChange={(v) => set({ teamStay: v })} />
        <InheritNote text={t('ui.inherit')} linkLabel={t('ui.inheritLink')} href={withLang(lang, 'decoder')} />
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="counter-offer" />
    </div>
  )
}
