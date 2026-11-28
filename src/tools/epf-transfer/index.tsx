import { useEffect, useMemo, useState } from 'react'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { Card, ResultHeading, DateField, Disclaimer, Receipt, ResultHero, Select, Toggle } from '../../components/ui'
import { TOOL_SOURCES } from '../../data/sources'
import { epfGuide, EPFO_MEMBER_PORTAL, type EpfIntent } from '../../engine/epf'
import { readJson, writeJson } from '../../lib/storage'
import { useT, type Lang } from '../../i18n'

const STORAGE_KEY = 'switchkarle.epf.v1' as const

interface Draft {
  intent: EpfIntent
  joinDate: string
  exitDate: string
  dateOfExitMarked: boolean
  nameMatchesAadhaar: boolean
  dobMatchesAadhaar: boolean
}

const DEFAULT: Draft = {
  intent: 'transfer',
  joinDate: '2023-04-01',
  exitDate: '2026-08-31',
  dateOfExitMarked: false,
  nameMatchesAadhaar: true,
  dobMatchesAadhaar: true,
}

export default function EpfTransferTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="epf-transfer">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const [draft, setDraft] = useState<Draft>(DEFAULT)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setDraft(readJson<Draft>(STORAGE_KEY, DEFAULT))
    setHydrated(true)
  }, [])
  useEffect(() => {
    if (!hydrated) return
    writeJson(STORAGE_KEY, draft)
  }, [draft, hydrated])

  const result = useMemo(() => {
    try {
      return epfGuide(draft)
    } catch {
      return null
    }
  }, [draft])

/** Untouched fixture on first paint = worked example, not the user's data. */
  const isExample = JSON.stringify(draft) === JSON.stringify(DEFAULT)
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))
  const verdictKey = result
    ? result.prematureWithdrawalTrap
      ? 'epf-transfer.verdict.withdraw'
      : result.recommendedIntent === 'withdraw'
        ? 'epf-transfer.verdict.okWithdraw'
        : 'epf-transfer.verdict.transfer'
    : 'epf-transfer.verdict.transfer'
  // One thing to do first, never a list (PRODUCT.md rule 9; round 3): an
  // unmarked date of exit freezes the transfer, then a KYC mismatch blocks the
  // claim, else the claim itself. A flag used here is not repeated below.
  const firstFlag =
    result?.flags.find((f) => f.id === 'doe-unmarked') ??
    result?.flags.find((f) => f.id === 'name-mismatch' || f.id === 'dob-mismatch')
  // Someone taking the money out is not told to file a transfer claim.
  const doFirst = firstFlag
    ? t(`epf-transfer.flag.${firstFlag.id}`)
    : draft.intent === 'transfer'
      ? t('epf-transfer.step.form13')
      : null

  return (
    <div data-tool="epf-transfer" className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <ResultHero
          sample={isExample}
          label={t('hero.epf-transfer')}
          value={String(result?.completedYears ?? 0)}
          verdict={t(verdictKey, { years: result?.completedYears ?? 0 })}
          tone={result?.prematureWithdrawalTrap ? 'alarm' : 'neutral'}
        >
          <Receipt ids={TOOL_SOURCES['epf-transfer']} />
        </ResultHero>
        {result && (
          <Card className="space-y-2">
            {doFirst && (
              <div data-do-first className="rounded-xl bg-paper px-3 py-2.5">
                <p className="text-[12px] font-semibold text-ink-soft">{t('epf-transfer.doFirst.label')}</p>
                <p className="mt-0.5 text-[14px] font-semibold leading-relaxed text-ink">{doFirst}</p>
              </div>
            )}
            {result.flags.filter((f) => f.id !== firstFlag?.id).map((f) => (
              <p key={f.id} className={`text-[13px] leading-relaxed ${f.severity === 'red' ? 'text-alarm' : f.severity === 'amber' ? 'text-amberflag' : 'text-ink-soft'}`}>
                {t(`epf-transfer.flag.${f.id}`)}
              </p>
            ))}
            <h3 className="pt-2 text-[15px] font-semibold">{t('epf-transfer.steps')}</h3>
            <ol className="list-decimal space-y-1 pl-5 text-[14px] leading-relaxed text-ink-soft">
              {result.stepIds.map((id) => (
                <li key={id}>{t(`epf-transfer.step.${id}`)}</li>
              ))}
            </ol>
            <p className="text-[14px] leading-relaxed text-ink-soft">{t('epf-transfer.uan.line')}</p>
            <p className="text-[13px]">
              <a href={EPFO_MEMBER_PORTAL} className="font-semibold underline" target="_blank" rel="noreferrer">
                {t('epf-transfer.portal')}
              </a>
            </p>
          </Card>
        )}
        <p className="text-[14px] leading-relaxed text-ink-soft">{t('epf-transfer.provisional')}</p>
        <Disclaimer>{t('ui.disclaimer')}</Disclaimer>
      </div>
      <Card className="space-y-3 lg:row-span-2 lg:sticky lg:top-20">
        <h2 className="text-[18px] font-semibold leading-snug">{t('epf-transfer.formTitle')}</h2>
        <Select
          label={t('epf-transfer.intent')} hint={t('epf-transfer.intentHint')}
          value={draft.intent}
          onChange={(v) => set({ intent: v })}
          options={[
            { value: 'transfer', label: t('epf-transfer.intent.transfer') },
            { value: 'withdraw', label: t('epf-transfer.intent.withdraw') },
          ]}
        />
        <DateField
          label={t('epf-transfer.join')}
          hint={t('epf-transfer.tenureScope')}
          value={draft.joinDate}
          onChange={(v) => set({ joinDate: v })}
        />
        <DateField label={t('epf-transfer.exit')} value={draft.exitDate} onChange={(v) => set({ exitDate: v })} />
        <Toggle label={t('epf-transfer.doe')} hint={t('epf-transfer.doeHint')} checked={draft.dateOfExitMarked} onChange={(v) => set({ dateOfExitMarked: v })} />
        <Toggle label={t('epf-transfer.name')} hint={t('epf-transfer.nameHint')} checked={draft.nameMatchesAadhaar} onChange={(v) => set({ nameMatchesAadhaar: v })} />
        <Toggle label={t('epf-transfer.dob')} checked={draft.dobMatchesAadhaar} onChange={(v) => set({ dobMatchesAadhaar: v })} />
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="epf-transfer" />
    </div>
  )
}
