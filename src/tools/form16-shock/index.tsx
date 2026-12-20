import { useEffect, useMemo, useState } from 'react'
import { form16Shock } from '../../engine/form16'
import { formatINR } from '../../engine/format'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { Card, ResultHeading, CopyButton, Disclaimer, Ledger, MoneyField, Receipt, ResultHero, ShareRow, useAsking } from '../../components/ui'
import { PrivacyLine } from '../../components/PrivacyLine'
import { ptSourceId, TOOL_SOURCES } from '../../data/sources'
import { decodeOffer } from '../../engine/salary'
import { DECODER_STORAGE_KEY, DEFAULT_OFFER, loadOffer } from '../../data/defaults'
import { computeTax, STANDARD_DEDUCTION } from '../../engine/tax'
import { readJson, writeJson } from '../../lib/storage'
import { useT, type Lang } from '../../i18n'

const STORAGE_KEY = 'switchkarle.form16.v1' as const

interface Draft {
  employer1Gross: number
  employer1Tds: number
  employer2Gross: number
  employer2Tds: number
}

/**
 * What first paint shows when neither storage nor the Decoder seeds the fields:
 * a real two-employer year. Employer 1 paid ₹10,00,000 from April to September,
 * employer 2 pays ₹13,00,000 from October to March, and each withheld tax as if
 * it were the only one. The gap that leaves is the lesson (golden in
 * `src/engine/form16.test.ts`). Employer 2 is still never cloned from employer 1.
 */
/** Figures for the hidden computation while nothing is typed; never shown (PRODUCT rule 1, 2026-12-03). */
const PLACEHOLDER: Draft = {
  employer1Gross: 1_000_000,
  employer1Tds: computeTax(1_000_000 - STANDARD_DEDUCTION.new, 'new').totalTax,
  employer2Gross: 1_300_000,
  employer2Tds: computeTax(1_300_000 - STANDARD_DEDUCTION.new, 'new').totalTax,
}

/** Empty until typed. */
const FIXTURE: Draft = { employer1Gross: 0, employer1Tds: 0, employer2Gross: 0, employer2Tds: 0 }

export default function Form16ShockTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="form16-shock">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const [draft, setDraft] = useState<Draft>(FIXTURE)
  const [regime, setRegime] = useState<'new' | 'old'>('new')
  const [hydrated, setHydrated] = useState(false)
  // The regime is seeded from the Decoder, whose old-regime figure takes off the
  // state's professional tax, so its source is named (TR2-05).
  const [ptId, setPtId] = useState(() => ptSourceId(DEFAULT_OFFER.state))

  useEffect(() => {
    let decoderHasData = false
    try {
      decoderHasData = localStorage.getItem(DECODER_STORAGE_KEY) != null
    } catch {
      /* storage unavailable */
    }
    const offer = loadOffer()
    setPtId(ptSourceId(offer.state))
    const b = decodeOffer(offer)
    const saved = readJson<Draft | null>(STORAGE_KEY, null)
    // With no saved figures the year is new-regime; a decoded offer brings its own regime.
    setRegime(saved || decoderHasData ? b.recommendedRegime : 'new')
    // Employer 2 is never cloned from employer 1's figures (master plan 3.3).
    setDraft(
      saved ??
        (decoderHasData ? { employer1Gross: b.grossSalary, employer1Tds: 0, employer2Gross: 0, employer2Tds: 0 } : FIXTURE),
    )
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    writeJson(STORAGE_KEY, draft)
  }, [draft, hydrated])

  const filled = draft.employer1Gross > 0 && draft.employer2Gross > 0
  const result = useMemo(() => form16Shock({ ...(filled ? draft : PLACEHOLDER), regime }), [draft, filled, regime])
  // PRODUCT rule 1 (2026-12-03): no answer until the visitor's own facts are in.
  const waiting = !filled
  const asking = useAsking(waiting, hydrated)
  const verdict =
    result.shock > 0
      ? t('form16-shock.verdict.owe', { amount: formatINR(result.shock) })
      : t('form16-shock.verdict.ok', { amount: formatINR(-result.shock) })
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))
  const form12b = t('form16-shock.form12b', {
    gross: formatINR(draft.employer1Gross),
    tds: formatINR(draft.employer1Tds),
  })

  const copyText = [
    verdict,
    `${t('form16-shock.taxable')}: ${formatINR(result.combinedTaxableApprox)}`,
    `${t('form16-shock.tax')}: ${formatINR(result.taxIfSingleEmployer)}`,
    `${t('form16-shock.tds')}: ${formatINR(result.tdsTotal)}`,
    t('ui.disclaimer'),
  ].join('\n')

  return (
    <div data-tool="form16-shock" data-asking={asking ? '' : undefined} className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <ResultHero
          waiting={waiting ? t('wait.form16-shock') : undefined}
          label={t(result.shock > 0 ? 'hero.form16-shock.owe' : 'hero.form16-shock.ok')}
          value={formatINR(Math.abs(result.shock))}
          verdict={verdict}
          tone={result.shock > 0 ? 'alarm' : 'leaf'}
        >
          <Ledger
            rows={[
              { label: t('form16-shock.taxable'), value: formatINR(result.combinedTaxableApprox) },
              { label: t('form16-shock.tax'), value: formatINR(result.taxIfSingleEmployer), strong: true },
              { label: t('form16-shock.tds'), value: formatINR(result.tdsTotal) },
            ]}
          />
          <Receipt ids={[...TOOL_SOURCES['form16-shock'], ptId]} />
        </ResultHero>
        {!waiting && (
        <>
        <p className="text-[14px] leading-relaxed text-ink-soft">{t('form16-shock.stdNote')}</p>
        <p className="text-[14px] leading-relaxed text-ink-soft">{t('form16-shock.omit234')}</p>
        {!waiting && (
          <Card className="space-y-2">
            <h3 className="text-[15px] font-semibold">{t('form16-shock.form12bTitle')}</h3>
            <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-ink-soft">{form12b}</p>
            <CopyButton text={form12b} label={t('ui.copy')} copiedLabel={t('ui.copied')} />
            <p className="text-xs leading-relaxed text-ink-faint">{t('form16-shock.form12bNote')}</p>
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
        </>
        )}
        <Disclaimer>{t('ui.disclaimer')}</Disclaimer>
      </div>
      <Card className="space-y-3 lg:row-span-2 lg:sticky lg:top-20">
        <h2 className="text-[18px] font-semibold leading-snug">{t('form16-shock.formTitle')}</h2>
        <PrivacyLine />
        <MoneyField label={t('form16-shock.e1gross')} hint={t('form16-shock.grossHint')} placeholder={t('ui.money.placeholder')} value={draft.employer1Gross} onChange={(v) => set({ employer1Gross: v })} />
        <MoneyField label={t('form16-shock.e1tds')} placeholder={t('ui.money.placeholder')} value={draft.employer1Tds} onChange={(v) => set({ employer1Tds: v })} />
        <MoneyField label={t('form16-shock.e2gross')} hint={t('form16-shock.grossHint')} placeholder={t('ui.money.placeholder')} value={draft.employer2Gross} onChange={(v) => set({ employer2Gross: v })} />
        <MoneyField label={t('form16-shock.e2tds')} placeholder={t('ui.money.placeholder')} value={draft.employer2Tds} onChange={(v) => set({ employer2Tds: v })} />
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="form16-shock" />
    </div>
  )
}
