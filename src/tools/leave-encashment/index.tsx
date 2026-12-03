import { useEffect, useMemo, useState } from 'react'
import { leaveEncash } from '../../engine/leaveEncash'
import { formatINR } from '../../engine/format'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import {
  Card,
  ResultHeading,
  Disclaimer,
  Ledger,
  MoneyField,
  NumberField,
  Receipt,
  ResultHero,
  Select,
  ShareRow,
  useAsking,
} from '../../components/ui'
import { PrivacyLine } from '../../components/PrivacyLine'
import { TOOL_SOURCES } from '../../data/sources'
import { fillFromCurrentJob, loadCurrentJob, rememberCurrentJob } from '../../data/currentJob'
import { readJson, writeJson } from '../../lib/storage'
import { useT, type Lang } from '../../i18n'

const STORAGE_KEY = 'switchkarle.leave.v1' as const

interface Draft {
  balanceDays: number
  monthlyBasic: number
  dailyBasis: '26' | '30'
  reason: 'resignation' | 'retirement'
}

/** Empty until typed (PRODUCT rule 1, 2026-12-03). */
const DEFAULT_DRAFT: Draft = {
  balanceDays: NaN,
  monthlyBasic: 0,
  dailyBasis: '26',
  reason: 'resignation',
}

export default function LeaveEncashmentTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="leave-encashment">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const [draft, setDraft] = useState<Draft>(DEFAULT_DRAFT)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const job = loadCurrentJob()
    const saved = readJson<Draft | null>(STORAGE_KEY, null)
    const fill = (d: Draft) =>
      fillFromCurrentJob(d, job, { shared: { monthlyBasic: 'monthlyBasic' } }, saved != null)
    if (saved) {
      // Retirement path is hidden (master plan 5.2): the switcher case this
      // tool shows is resignation. Coerce any stored retirement draft.
      setDraft(fill({ ...saved, reason: 'resignation' }))
    } else {
      setDraft(fill(DEFAULT_DRAFT))
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    writeJson(STORAGE_KEY, draft)
  }, [draft, hydrated])

  const filled = draft.balanceDays > 0 && draft.monthlyBasic > 0
  // Nothing typed yet: computed on placeholder figures so the code below has numbers, but none is shown.
  const result = useMemo(
    () => leaveEncash(filled ? draft : { ...draft, balanceDays: 1, monthlyBasic: 1 }),
    [draft, filled],
  )
  // PRODUCT rule 1 (2026-12-03): no answer until the visitor's own facts are in.
  const waiting = !filled
  const asking = useAsking(waiting, hydrated)
  const verdict = result.isResignation
    ? t('leave-encashment.verdict.resign', { amount: formatINR(result.gross) })
    : t('leave-encashment.verdict.retire', { amount: formatINR(result.gross) })
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))

  const copyText = [
    verdict,
    `${t('leave-encashment.gross')}: ${formatINR(result.gross)}`,
    `${t('leave-encashment.exempt')}: ${formatINR(result.exempt)}`,
    `${t('leave-encashment.taxable')}: ${formatINR(result.taxable)}`,
    result.isResignation ? t('leave-encashment.caseNote') : '',
    t('leave-encashment.limbsNote'),
    t('ui.disclaimer'),
  ]
    .filter(Boolean)
    .join('\n')

  return (
    <div data-tool="leave-encashment" data-asking={asking ? '' : undefined} className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        <ResultHero
          waiting={waiting ? t('wait.leave-encashment') : undefined}
          label={t('hero.leave-encashment')}
          value={formatINR(result.gross)}
          sub={t('leave-encashment.why', {
            days: draft.balanceDays,
            basic: formatINR(draft.monthlyBasic),
            basis: draft.dailyBasis,
          })}
          verdict={verdict}
          tone={result.taxable > 0 ? 'amber' : 'leaf'}
        >
          <Ledger
            rows={[
              { label: t('leave-encashment.gross'), value: formatINR(result.gross), strong: true },
              { label: t('leave-encashment.exempt'), value: formatINR(result.exempt), tone: 'gain' },
              { label: t('leave-encashment.taxable'), value: formatINR(result.taxable), tone: result.taxable > 0 ? 'loss' : undefined },
            ]}
          />
          <Receipt ids={TOOL_SOURCES['leave-encashment']} />
        </ResultHero>
        {!waiting && (
        <>
        {result.isResignation && <p className="text-[14px] leading-relaxed text-ink-soft">{t('leave-encashment.caseNote')}</p>}
        <p className="text-[14px] leading-relaxed text-ink-soft">{t('leave-encashment.limbsNote')}</p>
        <p className="text-[14px] leading-relaxed text-ink-soft">{t('leave-encashment.note')}</p>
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
        <h2 className="text-[18px] font-semibold leading-snug">{t('leave-encashment.formTitle')}</h2>
        <PrivacyLine />
        <NumberField
          allowBlank
          label={t('leave-encashment.days')}
          placeholder={t('ui.eg', { v: 20 })}
          suffix={t('unit.days')}
          value={draft.balanceDays}
          onChange={(v) => set({ balanceDays: v })}
        />
        <MoneyField
          label={t('leave-encashment.basic')}
          placeholder={t('ui.money.placeholderMonthly')}
          value={draft.monthlyBasic}
          onChange={(v) => {
            set({ monthlyBasic: v })
            rememberCurrentJob({ monthlyBasic: v })
          }}
        />
        <Select
          label={t('leave-encashment.basis')}
          value={draft.dailyBasis}
          onChange={(v) => set({ dailyBasis: v })}
          options={[
            { value: '26', label: t('leave-encashment.basis.26') },
            { value: '30', label: t('leave-encashment.basis.30') },
          ]}
        />
        <p className="text-xs leading-snug text-ink-faint">{t('ui.currentJob')}</p>
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="leave-encashment" />
    </div>
  )
}
