import { useEffect, useMemo, useState } from 'react'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { Card, ResultHeading, Disclaimer, NumberField, Select, Toggle, VerdictBanner } from '../../components/ui'
import { BGV_CORE_DOCS, bgvPrep, bgvSteps, type BgvCompanyType } from '../../engine/bgv'
import { readJson, writeJson } from '../../lib/storage'
import { useT, type Lang } from '../../i18n'

const STORAGE_KEY = 'switchkarle.bgv.v1' as const

interface Draft {
  gapMonths: number
  dualPf: boolean
  relievingPending: boolean
  companyType: BgvCompanyType
}

/** What the check usually looks at (round 5): four lines, each restating a fact the page already gives. */
const LOOKS = ['employer', 'education', 'pf', 'identity'] as const

const DEFAULT: Draft = { gapMonths: 0, dualPf: false, relievingPending: false, companyType: 'product' }

export default function BgvPrepTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="bgv-prep">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const [draft, setDraft] = useState<Draft>(DEFAULT)
  const [hydrated, setHydrated] = useState(false)
  // No verdict until the person has answered something here (re-score,
  // 2026-12-03): a green "nothing will be flagged" on untouched defaults read
  // as a promise about someone the page knew nothing about.
  const [answered, setAnswered] = useState(false)

  useEffect(() => {
    const saved = readJson<Draft | null>(STORAGE_KEY, null)
    if (saved) {
      setDraft(saved)
      setAnswered(true)
    }
    setHydrated(true)
  }, [])
  useEffect(() => {
    if (!hydrated || !answered) return
    writeJson(STORAGE_KEY, draft)
  }, [draft, hydrated, answered])

  const result = useMemo(() => bgvPrep(draft), [draft])
  const steps = bgvSteps(result.items)
  // Everything not numbered above shows once, as a line: the company-type tip.
  const loose = result.items.filter((item) => item.id !== 'core-docs' && !steps.includes(item.id))
  const set = (patch: Partial<Draft>) => {
    setAnswered(true)
    setDraft((d) => ({ ...d, ...patch }))
  }

  return (
    <div data-tool="bgv-prep" className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        {/* Answer first: say plainly when nothing will be flagged (round 6). */}
        {!answered ? (
          <div data-bgv-unanswered className="space-y-2">
            <p className="text-[15px] font-semibold leading-relaxed">{t('bgv-prep.verdict.unanswered')}</p>
            {/* Someone whose answers are all the defaults still gets a verdict (re-score, 2026-12-03). */}
            <button type="button" onClick={() => setAnswered(true)} className="text-[14px] font-semibold text-ink underline">
              {t('bgv-prep.noneApply')}
            </button>
          </div>
        ) : (
        <VerdictBanner tone={result.highRisk ? 'alarm' : 'leaf'}>
          {t(
            result.highRisk
              ? 'bgv-prep.verdict.risk'
              : result.items.some((i) => i.severity === 'amber')
                ? 'bgv-prep.verdict.ok'
                : 'bgv-prep.verdict.clear',
          )}
        </VerdictBanner>
        )}
        <Card className="space-y-3">
          {/* Before you join: one lead step, at most two after it (rule 9, as on the PF page). */}
          <h3 className="text-[15px] font-semibold">{t('bgv-prep.todo.title')}</h3>
          <ol data-bgv-todo className="list-decimal space-y-1.5 pl-5">
            {steps.map((id, i) => {
              const severity = result.items.find((item) => item.id === id)?.severity
              const colour = severity === 'red' ? 'text-alarm' : severity === 'amber' ? 'text-amberflag' : i === 0 ? 'text-ink' : 'text-ink-soft'
              return (
                <li key={id} className={`leading-relaxed ${i === 0 ? 'text-[15px] font-semibold' : 'text-[13px]'} ${colour}`}>
                  {id === 'core-docs' ? t('bgv-prep.todo.docs') : t(`bgv-prep.item.${id}`)}
                </li>
              )
            })}
          </ol>
          {loose.map((item) => (
            <p
              key={item.id}
              className={`text-[13px] leading-relaxed ${item.severity === 'red' ? 'text-alarm' : item.severity === 'amber' ? 'text-amberflag' : 'text-ink-soft'}`}
            >
              {t(`bgv-prep.item.${item.id}`)}
            </p>
          ))}
          <div data-core-docs>
            <p className="text-[13px] font-semibold leading-relaxed text-ink">{t('bgv-prep.item.core-docs')}</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] leading-relaxed text-ink-soft">
              {BGV_CORE_DOCS.map((id) => (
                <li key={id}>{t(`bgv-prep.doc.${id}`)}</li>
              ))}
            </ul>
          </div>
        </Card>
        {/* What the check usually looks at: last in the answer, so on a phone it sits
            right above the form without pushing the verdict down (rules 1 and 4). */}
        <section data-bgv-looks className="space-y-1.5">
          <h3 className="text-[15px] font-semibold">{t('bgv-prep.looks.title')}</h3>
          <p className="text-[13px] leading-relaxed text-ink-soft">{t('bgv-prep.looks.intro')}</p>
          <ul className="list-disc space-y-0.5 pl-5 text-[13px] leading-relaxed text-ink-soft">
            {LOOKS.map((id) => (
              <li key={id}>{t(`bgv-prep.looks.${id}`)}</li>
            ))}
          </ul>
        </section>
        <Disclaimer>{t('ui.disclaimer.guide')}</Disclaimer>
      </div>
      {/* Typing into a field counts as an answer even when the value stays the same (a 0 typed over 0). */}
      <Card className="space-y-3 lg:row-span-2 lg:sticky lg:top-20" onInputCapture={() => setAnswered(true)}>
        <h2 className="text-[18px] font-semibold leading-snug">{t('bgv-prep.formTitle')}</h2>
        <NumberField integer label={t('bgv-prep.gap')} hint={t('bgv-prep.gapHint')} suffix={t('unit.months')} value={draft.gapMonths} onChange={(v) => set({ gapMonths: v })} />
        <Toggle label={t('bgv-prep.dualPf')} checked={draft.dualPf} onChange={(v) => set({ dualPf: v })} />
        <Toggle label={t('bgv-prep.relieving')} checked={draft.relievingPending} onChange={(v) => set({ relievingPending: v })} />
        <Select
          label={t('bgv-prep.company')}
          value={draft.companyType}
          onChange={(v) => set({ companyType: v })}
          options={[
            { value: 'product', label: t('bgv-prep.company.product') },
            { value: 'services', label: t('bgv-prep.company.services') },
            { value: 'gcc', label: t('bgv-prep.company.gcc') },
            { value: 'startup', label: t('bgv-prep.company.startup') },
          ]}
        />
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="bgv-prep" />
    </div>
  )
}
