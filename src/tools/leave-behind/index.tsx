import { useState } from 'react'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { Card, CopyButton, MoneyField, ResultHero } from '../../components/ui'
import { leaveBehind, LEAVE_BEHIND_ITEMS, type LeaveBehindInput, type LeaveBehindItem } from '../../engine/leaveBehind'
import { formatINR } from '../../engine/format'
import { toolHref } from '../../lib/toolHref'
import { useLang, useT, type Lang } from '../../i18n'

/**
 * What you leave behind (2026-12-17): the shares, bonus and payback someone
 * gives up by moving now, added up into the joining bonus to ask for. Every
 * amount is the person's own; the page adds them and writes the ask. Nothing
 * here is saved: the figures live in memory for this visit only.
 */

/** The tool that works out each amount, where the site has one. */
const HELPER: Partial<Record<LeaveBehindItem, string>> = {
  shares: 'esop-reality',
  bonus: 'variable-reality',
  payback: 'bonus-clawback',
  buyout: 'notice-buyout',
}

const LINK = 'inline-flex min-h-[44px] items-center text-[14px] font-semibold text-saffron-strong underline underline-offset-4'

export default function LeaveBehindTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="leave-behind">
      <Body />
    </IslandRoot>
  )
}

const EMPTY: LeaveBehindInput = { shares: 0, bonus: 0, payback: 0, buyout: 0, other: 0 }

function Body() {
  const t = useT()
  const { lang } = useLang()
  const [values, setValues] = useState<LeaveBehindInput>(EMPTY)
  const result = leaveBehind(values)
  const label = t('leave-behind.label')

  return (
    <div data-tool="leave-behind" className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:items-start">
      <Card className="space-y-4">
        <p className="text-[15px] leading-relaxed text-ink-soft">{t('leave-behind.lead')}</p>
        {LEAVE_BEHIND_ITEMS.map((id) => {
          const helper = HELPER[id]
          return (
            <div key={id}>
              <MoneyField
                label={t(`leave-behind.field.${id}`)}
                hint={t(`leave-behind.field.${id}.hint`)}
                placeholder={t('ui.money.placeholder')}
                value={values[id]}
                onChange={(v) => setValues((prev) => ({ ...prev, [id]: v }))}
              />
              {helper && (
                <a href={toolHref(lang, helper)} data-leave-behind-helper={helper} className={LINK}>
                  {t(`leave-behind.field.${id}.helper`)}
                </a>
              )}
            </div>
          )
        })}
      </Card>

      <div className="space-y-4">
        {result.status === 'nothing' ? (
          <ResultHero label={label} waiting={t('leave-behind.waiting')} />
        ) : result.status !== 'ok' ? (
          <ResultHero label={label} verdict={t('leave-behind.check')} tone="amber" />
        ) : (
          <Answer total={result.total} ask={result.ask} items={result.items} />
        )}
        <NextStep from="leave-behind" />
      </div>
    </div>
  )
}

function Answer({ total, ask, items }: { total: number; ask: number; items: readonly { id: LeaveBehindItem; amount: number }[] }) {
  const t = useT()
  const parts = items.map((x) => t(`leave-behind.msg.${x.id}`, { amount: formatINR(x.amount) }))
  const list =
    parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(t('leave-behind.msg.comma'))}${t('leave-behind.msg.and')}${parts.at(-1)!}`
  const message = t('leave-behind.message', { total: formatINR(total), items: list, ask: formatINR(ask) })
  return (
    <>
      <ResultHero
        label={t('leave-behind.label')}
        value={formatINR(total)}
        verdict={t('leave-behind.verdict', { ask: formatINR(ask) })}
        tone="neutral"
      >
        <p className="text-[13px] leading-relaxed text-ink-soft">{t('leave-behind.how')}</p>
      </ResultHero>
      <Card className="space-y-3">
        <p className="text-[14px] font-semibold text-ink">{t('leave-behind.messageLabel')}</p>
        <p data-leave-behind-message className="whitespace-pre-line rounded-xl bg-paper px-3.5 py-3 text-[15px] leading-relaxed text-ink">
          {message}
        </p>
        <CopyButton text={message} label={t('ui.copy')} copiedLabel={t('ui.copied')} />
        <ul className="list-disc space-y-1 pl-5 pt-1 text-[14px] leading-relaxed text-ink-soft">
          <li>{t('leave-behind.tip.proof')}</li>
          <li>{t('leave-behind.tip.other')}</li>
          <li>{t('leave-behind.tip.payback')}</li>
        </ul>
      </Card>
    </>
  )
}
