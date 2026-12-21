import { useEffect, useMemo, useState } from 'react'
import type { OfferInput, StateCode } from '../../engine/types'
import { STATE_NAMES } from '../../engine/professionalTax'
import { compareOffers } from '../../engine/compare'
import { formatINR, formatLPA } from '../../engine/format'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import {
  Card,
  ResultHeading,
  CompareBars,
  DeltaTable,
  Disclaimer,
  InheritNote,
  MoneyField,
  Receipt,
  ResultHero,
  Select,
  ShareRow,
  Toggle,
  useAsking,
} from '../../components/ui'
import { offerSources, ptSourceId, TOOL_SOURCES } from '../../data/sources'
import { PrivacyLine } from '../../components/PrivacyLine'
import { BLANK_OFFER, DEFAULT_OFFER, hasSavedOffer, loadOffer } from '../../data/defaults'
import { readJson, writeJson } from '../../lib/storage'
import { useLang, useT, type Lang } from '../../i18n'
import { withLang } from '../../lib/langPath'

const STORAGE_KEY = 'switchkarle.compare.v1' as const

type Slot = { label: string; offer: OfferInput }

/** Both offers empty until typed (PRODUCT rule 1, 2026-12-03). */
const BLANK_SLOTS: Slot[] = [
  { label: 'A', offer: BLANK_OFFER },
  { label: 'B', offer: BLANK_OFFER },
]

/** An offer saved in the Decoder is the visitor's own offer A; offer B is never invented. */
function defaultSlots(): Slot[] {
  if (!hasSavedOffer()) return BLANK_SLOTS
  const a = loadOffer()
  return [
    { label: 'A', offer: a },
    { label: 'B', offer: { ...BLANK_OFFER, state: a.state } },
  ]
}

export default function OfferComparisonTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="offer-comparison">
      <CompareBody />
    </IslandRoot>
  )
}

function CompareBody() {
  const t = useT()
  const { lang } = useLang()
  const [slots, setSlots] = useState<Slot[]>(BLANK_SLOTS)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const saved = readJson<Slot[] | null>(STORAGE_KEY, null)
    setSlots(saved && saved.length >= 2 ? saved : defaultSlots())
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    writeJson(STORAGE_KEY, slots)
  }, [slots, hydrated])

  // Until every offer has a CTC, computed on the placeholder offer so the code below has numbers; none is shown.
  const result = useMemo(
    () => compareOffers(slots.map((s) => (s.offer.ctcAnnual > 0 ? s.offer : DEFAULT_OFFER))),
    [slots],
  )
  // PRODUCT rule 1 (2026-12-03): no answer until the visitor's own facts are in.
  const waiting = !slots.every((s) => s.offer.ctcAnnual > 0)
  const asking = useAsking(waiting, hydrated)

  const patch = (i: number, offer: OfferInput) => {
    setSlots((prev) => prev.map((s, idx) => (idx === i ? { ...s, offer } : s)))
  }

  const verdict =
    result.verdictIndex === null
      ? t('offer-comparison.verdict.tie')
      : t('offer-comparison.verdict.win', {
          label: slots[result.verdictIndex]!.label,
          amount: formatINR(result.forVerdict[result.verdictIndex]!.inHandMonthly),
        })

  // The winner's lead over the next-best offer, the figure the verdict turns on.
  const winner = result.verdictIndex
  const lead =
    winner === null
      ? 0
      : result.forVerdict[winner]!.inHandMonthly -
        Math.max(...result.forVerdict.filter((_, i) => i !== winner).map((b) => b.inHandMonthly))
  const copyText = waiting
    ? ''
    : [
        t('offer-comparison.copyTitle'),
        ...slots.map(
          (s, i) =>
            `${t('offer-comparison.offer', { label: s.label })}: ${formatLPA(s.offer.ctcAnnual)} → ${formatINR(result.forVerdict[i]!.inHandMonthly)}/${t('offer-comparison.perMonth')}`,
        ),
        verdict ?? '',
        t('ui.disclaimer'),
      ].join('\n')

  const rows = [
    {
      label: t('offer-comparison.row.ctc'),
      a: formatLPA(slots[0]!.offer.ctcAnnual),
      b: formatLPA(slots[1]!.offer.ctcAnnual),
    },
    {
      label: t('offer-comparison.row.inHand'),
      a: formatINR(result.forVerdict[0]!.inHandMonthly),
      b: formatINR(result.forVerdict[1]!.inHandMonthly),
    },
    {
      label: t('offer-comparison.row.ratio'),
      a: `${Math.round(result.forVerdict[0]!.inHandRatio * 100)}%`,
      b: `${Math.round(result.forVerdict[1]!.inHandRatio * 100)}%`,
    },
    {
      label: t('offer-comparison.row.variable'),
      a: formatLPA(slots[0]!.offer.variableAnnual),
      b: formatLPA(slots[1]!.offer.variableAnnual),
    },
  ]

  return (
    <div data-tool="offer-comparison" data-asking={asking ? '' : undefined} className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <ResultHero
          waiting={waiting ? t('wait.offer-comparison') : undefined}
          label={
            // While an offer is still blank the winner is worked out on placeholder figures:
            // naming it ("Offer C pays more") would be an answer the visitor never gave facts for.
            waiting || winner === null
              ? t('offer-comparison.delta')
              : t('hero.offer-comparison', { label: slots[winner]!.label })
          }
          value={winner === null ? undefined : `+${formatINR(lead)}`}
          unit={t('unit.perMonth')}
          verdict={verdict}
          tone={winner === null ? 'amber' : 'leaf'}
        >
          <CompareBars
            rows={slots.map((s, i) => ({
              label: t('offer-comparison.offer', { label: s.label }),
              display: `${formatINR(result.forVerdict[i]!.inHandMonthly)}${t('unit.perMonth')}`,
              value: result.forVerdict[i]!.inHandMonthly,
              strong: i === winner,
            }))}
          />
          <Receipt
            ids={[
              ...offerSources(TOOL_SOURCES['offer-comparison'], slots.some((s) => s.offer.gratuityInCtc)),
              ...slots.map((s) => ptSourceId(s.offer.state)),
            ]}
          />
        </ResultHero>
        {!waiting && (
        <>
        {slots.length === 2 ? (
          <Card>
            <h3 className="mb-3 text-[15px] font-semibold">{t('offer-comparison.delta')}</h3>
            <DeltaTable aLabel={slots[0]!.label} bLabel={slots[1]!.label} rows={rows} rowHeader={t('offer-comparison.delta')} />
          </Card>
        ) : (
          <Card className="space-y-2">
            <h3 className="text-[15px] font-semibold">{t('offer-comparison.delta')}</h3>
            {result.forVerdict.map((b, i) => (
              <p key={slots[i]!.label} className="tnum text-[13px]">
                <span className="font-bold">{slots[i]!.label}:</span> {formatINR(b.inHandMonthly)}/mo ·{' '}
                {formatLPA(slots[i]!.offer.ctcAnnual)}
              </p>
            ))}
          </Card>
        )}
        {result.flags.esopZeroed && (
          <p className="text-[14px] leading-relaxed text-ink-soft">{t('offer-comparison.esopPolicy')}</p>
        )}
        {result.flags.asymmetricGratuity && (
          <p className="text-[14px] leading-relaxed text-amberflag">{t('offer-comparison.flag.gratuity')}</p>
        )}
        {result.flags.asymmetricEmployerPf && (
          <p className="text-[14px] leading-relaxed text-amberflag">{t('offer-comparison.flag.pf')}</p>
        )}
        {result.flags.asymmetricPfCeiling && (
          <p className="text-[14px] leading-relaxed text-amberflag">{t('offer-comparison.flag.ceiling')}</p>
        )}
        {!waiting && (
          <ShareRow
            copyText={copyText}
            copyLabel={t('offer-comparison.copyLine')}
            copiedLabel={t('ui.copied')}
            printLabel={t('ui.print')}
          />
        )}
        </>
        )}
        <Disclaimer>{t('ui.disclaimer')}</Disclaimer>
      </div>

      <div className="space-y-4 lg:row-span-2 lg:sticky lg:top-20">
        <PrivacyLine />
        {slots.map((s, i) => (
          <MiniOffer
            key={s.label}
            title={t('offer-comparison.offer', { label: s.label })}
            offer={s.offer}
            onChange={(o) => patch(i, o)}
          />
        ))}
        {slots.length === 2 ? (
          <button
            type="button"
            className="min-h-[44px] w-full rounded-xl border border-line px-4 py-2.5 text-[13px] font-bold text-ink-soft"
            onClick={() =>
              setSlots((prev) => [
                ...prev,
                { label: 'C', offer: { ...BLANK_OFFER, state: prev[0]!.offer.state } },
              ])
            }
          >
            {t('offer-comparison.addThird')}
          </button>
        ) : (
          <button
            type="button"
            className="min-h-[44px] w-full rounded-xl border border-line px-4 py-2.5 text-[13px] font-bold text-ink-soft"
            onClick={() => setSlots((prev) => prev.slice(0, 2))}
          >
            {t('offer-comparison.removeThird')}
          </button>
        )}
        <InheritNote text={t('ui.inherit')} linkLabel={t('ui.inheritLink')} href={withLang(lang, 'decoder')} />
      </div>
      <NextStep className="lg:order-last lg:col-start-2" from="offer-comparison" />
    </div>
  )
}

function MiniOffer({
  title,
  offer,
  onChange,
}: {
  title: string
  offer: OfferInput
  onChange: (o: OfferInput) => void
}) {
  const t = useT()
  const set = (patch: Partial<OfferInput>) => onChange({ ...offer, ...patch })
  return (
    <Card className="space-y-3">
      <h2 className="text-[18px] font-semibold leading-snug">{title}</h2>
      <MoneyField
        label={t('decoder.field.ctc.label')} hint={t('decoder.field.ctc.labelHint')}
        placeholder={t('ui.money.placeholder')}
        value={offer.ctcAnnual}
        onChange={(v) => set({ ctcAnnual: v })}
      />
      <MoneyField
        label={t('decoder.field.variable.label')} hint={t('decoder.field.variable.labelHint')}
        placeholder={t('ui.money.placeholder')}
        value={offer.variableAnnual}
        onChange={(v) => set({ variableAnnual: v })}
      />
      <Select
        label={t('decoder.field.state.label')}
        value={offer.state}
        onChange={(v) => set({ state: v })}
        options={(Object.keys(STATE_NAMES) as StateCode[]).map((s) => ({
          value: s,
          label: t(`state.${s}`),
        }))}
      />
      <Toggle
        label={t('decoder.toggle.gratuity.label')}
        checked={offer.gratuityInCtc}
        onChange={(v) => set({ gratuityInCtc: v })}
      />
      <Toggle
        label={t('decoder.toggle.employerPf.label')}
        checked={offer.employerPfInCtc}
        onChange={(v) => set({ employerPfInCtc: v })}
      />
      <Toggle
        label={t('decoder.toggle.pfFull.label')}
        checked={offer.pfOnFullBasic}
        onChange={(v) => set({ pfOnFullBasic: v })}
      />
    </Card>
  )
}
