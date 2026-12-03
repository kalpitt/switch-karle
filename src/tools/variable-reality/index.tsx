import { useEffect, useMemo, useState } from 'react'
import type { OfferInput } from '../../engine/types'
import { variableReality } from '../../engine/variable'
import { formatINR, formatLPA } from '../../engine/format'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import {
  Card,
  ResultHeading,
  CompareBars,
  Disclaimer,
  InheritNote,
  MoneyField,
  NumberField,
  Receipt,
  ResultHero,
  ShareRow,
  useAsking,
} from '../../components/ui'
import { PrivacyLine } from '../../components/PrivacyLine'
import { offerSources, ptSourceId, TOOL_SOURCES } from '../../data/sources'
import { DEFAULT_OFFER, hasSavedOffer, loadOffer } from '../../data/defaults'
import { readJson, writeJson } from '../../lib/storage'
import { useT, useLang, type Lang } from '../../i18n'
import { withLang } from '../../lib/langPath'

const STORAGE_KEY = 'switchkarle.variable.v1' as const

interface Draft {
  ctc: number
  variable: number
  monthsInFy: number
}

/** What first paint shows when the Decoder has not seeded anything. */
/** Empty until typed (PRODUCT rule 1, 2026-12-03); a full year until told otherwise. */
const FIXTURE: Draft = {
  ctc: 0,
  variable: 0,
  monthsInFy: 12,
}

function fromDecoder(): Draft {
  if (!hasSavedOffer()) return FIXTURE
  const o = loadOffer()
  return { ctc: o.ctcAnnual, variable: o.variableAnnual, monthsInFy: 12 }
}

export default function VariableRealityTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="variable-reality">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const { lang } = useLang()
  const [draft, setDraft] = useState<Draft>(FIXTURE)
  const [template, setTemplate] = useState<OfferInput>(DEFAULT_OFFER)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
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

  const offer: OfferInput = useMemo(
    () => ({ ...template, ctcAnnual: draft.ctc, variableAnnual: draft.variable }),
    [template, draft.ctc, draft.variable],
  )
  // Nothing typed yet: computed on the default offer so the code below has numbers, but none is shown.
  const result = useMemo(
    () => variableReality({ offer: draft.ctc > 0 ? offer : DEFAULT_OFFER, monthsInFy: draft.monthsInFy }),
    [offer, draft.ctc, draft.monthsInFy],
  )
  const atRiskPct = result.quotedVariable <= 0 || draft.ctc <= 0 ? 0 : Math.round((result.quotedVariable / draft.ctc) * 100)
  // PRODUCT rule 1 (2026-12-03): no answer until the visitor's own facts are in.
  const waiting = !(draft.ctc > 0)
  const asking = useAsking(waiting, hydrated)
  const verdict = t('variable-reality.verdict', {
    pct: atRiskPct,
    fixed: formatINR(result.inHandMonthlyFixed),
    full: formatINR(result.rows[2]!.inHandMonthlyIfSpread),
  })
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))

  const copyText = [
    verdict,
    t('variable-reality.split', { fixed: formatLPA(result.fixedCtc), risk: formatLPA(result.proratedVariable) }),
    t('ui.disclaimer'),
  ].join('\n')

  return (
    <div data-tool="variable-reality" data-asking={asking ? '' : undefined} className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <ResultHero
          waiting={waiting ? t('wait.variable-reality') : undefined}
          label={t('hero.variable-reality')}
          value={formatINR(result.inHandMonthlyFixed)}
          unit={t('unit.perMonth')}
          verdict={verdict}
          tone={atRiskPct > 15 ? 'amber' : 'leaf'}
        >
          <Receipt ids={[...offerSources(TOOL_SOURCES['variable-reality'], template.gratuityInCtc), ptSourceId(template.state)]} />
        </ResultHero>
        {!waiting && (
        <>
        <Card>
          <h3 className="mb-3 text-[15px] font-semibold">{t('variable-reality.table')}</h3>
          <CompareBars
            rows={result.rows.map((row, i) => ({
              label: t('variable-reality.row', { pct: Math.round(row.fraction * 100) }),
              display: `${formatINR(row.inHandMonthlyIfSpread)}${t('unit.perMonth')}`,
              value: row.inHandMonthlyIfSpread,
              strong: i === 0,
            }))}
          />
          <p className="mt-3 text-[13px] text-ink-soft">
            {t('variable-reality.split', {
              fixed: formatLPA(result.fixedCtc),
              risk: formatLPA(result.proratedVariable),
            })}
          </p>
        </Card>
        <Card className="space-y-2">
          <p className="text-[14px] leading-relaxed text-ink-soft">
            {t('variable-reality.withheld', { amount: formatINR(result.withheldVsSpread.lumpNet) })}
          </p>
          <p className="text-[14px] leading-relaxed text-ink-soft">
            {t('variable-reality.spread', { amount: formatINR(result.withheldVsSpread.spreadMonthly) })}
          </p>
          {result.firstYearProrate && (
            <p className="text-[14px] leading-relaxed text-amberflag">{t('variable-reality.prorate', { months: result.monthsInFy })}</p>
          )}
          <p className="text-[14px] leading-relaxed text-ink-soft">{t('variable-reality.fullYearTax')}</p>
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
        <h2 className="text-[18px] font-semibold leading-snug">{t('variable-reality.formTitle')}</h2>
        <PrivacyLine />
        <MoneyField label={t('decoder.field.ctc.label')} hint={t('decoder.field.ctc.labelHint')} placeholder={t('ui.money.placeholder')} value={draft.ctc} onChange={(v) => set({ ctc: v })} />
        <MoneyField
          label={t('decoder.field.variable.label')} hint={t('decoder.field.variable.labelHint')}
          placeholder={t('ui.money.placeholder')}
          value={draft.variable}
          onChange={(v) => set({ variable: v })}
        />
        <NumberField
          integer
          label={t('variable-reality.months')}
          hint={t('variable-reality.monthsHint')}
          suffix={t('unit.months')}
          max={12}
          value={draft.monthsInFy}
          onChange={(v) => set({ monthsInFy: v })}
        />
        <InheritNote text={t('ui.inherit')} linkLabel={t('ui.inheritLink')} href={withLang(lang, 'decoder')} />
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="variable-reality" />
    </div>
  )
}
