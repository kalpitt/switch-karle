import { useEffect, useMemo, useState } from 'react'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { Card, ResultHeading, DateField, Disclaimer, Receipt, ResultHero, Select, Toggle, useAsking } from '../../components/ui'
import { TOOL_SOURCES } from '../../data/sources'
import { epfGuide, EPFO_MEMBER_PORTAL, type EpfIntent } from '../../engine/epf'
import { formatLongDate } from '../../lib/formatDate'
import { readJson, writeJson } from '../../lib/storage'
import { todayIso } from '../../lib/today'
import { useLang, useT, type Lang } from '../../i18n'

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
  // Empty until typed (PRODUCT rule 1, 2026-12-03).
  joinDate: '',
  exitDate: '',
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
  const { lang } = useLang()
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

  const waiting = !draft.joinDate || !draft.exitDate
  const asking = useAsking(waiting, hydrated)
  const result = useMemo(() => {
    if (waiting) return null
    try {
      return epfGuide(draft)
    } catch {
      return null
    }
  }, [draft, waiting])
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))
  const years = result?.completedYears ?? 0
  const trap = result?.prematureWithdrawalTrap ?? false
  // The years, said once in a plain sentence: transfer, or a 5-year withdrawal.
  const yearsKey = result?.recommendedIntent === 'withdraw' ? 'epf-transfer.verdict.okWithdraw' : 'epf-transfer.verdict.transfer'
  // The hero answers "what do I do first", one thing, never a list (PRODUCT.md
  // rule 9; round 5). Taking the money out before 5 years leads with that bad
  // news (rule 4), and every flag stays listed below. Otherwise an unmarked
  // date of exit freezes the transfer, then a KYC mismatch blocks the claim,
  // else the claim itself. A flag used in the hero is not repeated below.
  const firstFlag = trap
    ? undefined
    : (result?.flags.find((f) => f.id === 'doe-unmarked') ??
      result?.flags.find((f) => f.id === 'name-mismatch' || f.id === 'dob-mismatch'))
  // Name the visitor's own last day once it has passed. Never on the example
  // (rule 1), and only after hydration, so the server HTML does not read a clock.
  const lastDay =
    firstFlag?.id === 'doe-unmarked' && hydrated && draft.exitDate && draft.exitDate < todayIso()
      ? t('epf-transfer.doFirst.lastDay', { date: formatLongDate(draft.exitDate, lang) })
      : null
  let verdict: string
  let yearsLine: string | null = null
  if (!result) {
    verdict = t('epf-transfer.verdict.transfer', { years })
  } else if (trap) {
    verdict = t('epf-transfer.verdict.withdraw', { years })
  } else if (firstFlag) {
    const flag = t(`epf-transfer.flag.${firstFlag.id}`)
    verdict = lastDay ? `${lastDay} ${flag}` : flag
    yearsLine = t(yearsKey, { years })
  } else if (draft.intent === 'transfer') {
    verdict = t('epf-transfer.doFirst.form13')
    yearsLine = t('epf-transfer.verdict.transfer', { years })
  } else {
    verdict = t('epf-transfer.verdict.okWithdraw', { years })
  }

  return (
    <div data-tool="epf-transfer" data-asking={asking ? '' : undefined} className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <ResultHero
          waiting={waiting ? t('wait.epf-transfer') : undefined}
          label={t('hero.epf-transfer')}
          verdict={verdict}
          tone={trap ? 'alarm' : 'neutral'}
        >
          {yearsLine && <p data-pf-years className="text-[14px] leading-relaxed text-ink-soft">{yearsLine}</p>}
          <Receipt ids={TOOL_SOURCES['epf-transfer']} />
        </ResultHero>
        {result && (
          <Card className="space-y-2">
            {result.flags.filter((f) => f.id !== firstFlag?.id).map((f) => (
              <p key={f.id} className={`text-[13px] leading-relaxed ${f.severity === 'red' ? 'text-alarm' : f.severity === 'amber' ? 'text-amberflag' : 'text-ink-soft'}`}>
                {t(`epf-transfer.flag.${f.id}`)}
              </p>
            ))}
            <p className="text-[14px] leading-relaxed text-ink">{t('epf-transfer.uan.line')}</p>
            <h3 className="pt-2 text-[15px] font-semibold">{t('epf-transfer.steps')}</h3>
            <ol className="list-decimal space-y-1 pl-5 text-[14px] leading-relaxed text-ink-soft">
              {result.stepIds.map((id) => (
                <li key={id}>{t(`epf-transfer.step.${id}`)}</li>
              ))}
            </ol>
            <p className="text-[13px]">
              <a href={EPFO_MEMBER_PORTAL} className="font-semibold underline" target="_blank" rel="noreferrer">
                {t('epf-transfer.portal')}
              </a>
            </p>
          </Card>
        )}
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
