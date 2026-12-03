import { useMemo, useState, type ReactNode } from 'react'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { Card, CopyButton, DateField, Disclaimer, Receipt, ResultHeading, ResultHero, Select, TextField, Toggle } from '../../components/ui'
import { TOOL_SOURCES } from '../../data/sources'
import { BGV_CORE_DOCS } from '../../engine/bgv'
import { EPFO_MEMBER_PORTAL } from '../../engine/epf'
import { EPF_CLAIM_DEFICIENCY_DAYS, EPF_CLAIM_SETTLE_DAYS, joiningChecklist, type JoiningStepId, type PfExitAnswer } from '../../engine/joining'
import { formatLongDate } from '../../lib/formatDate'
import { toolHref } from '../../lib/toolHref'
import { useLang, useT, type Lang } from '../../i18n'

/**
 * Joining a new job: one short list for the week (round 6, 2026-12-02).
 *
 * Nothing is stored: the answers live only while the page is open, so the
 * first render on the client equals the server's (empty fields, "Not sure",
 * no relieving letter). No clock is read: "Today" is a tag, not a date.
 */
interface Draft {
  pfExitMarked: PfExitAnswer
  relievingInHand: boolean
  name: string
  company: string
  hr: string
  lwd: string
}

const DEFAULT: Draft = { pfExitMarked: 'unsure', relievingInHand: false, name: '', company: '', hr: '', lwd: '' }

export default function JoiningChecklistTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="joining-checklist">
      <Body />
    </IslandRoot>
  )
}

const linkCls = 'font-semibold text-ink underline'

function Body() {
  const t = useT()
  const { lang } = useLang()
  const [draft, setDraft] = useState<Draft>(DEFAULT)
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))

  const plan = useMemo(
    () => joiningChecklist({ pfExitMarked: draft.pfExitMarked, relievingInHand: draft.relievingInHand }),
    [draft.pfExitMarked, draft.relievingInHand],
  )
  const asksDoe = plan.mailAsks.includes('doe')
  const asksRelieving = plan.mailAsks.includes('relieving')
  const hasMail = plan.mailAsks.length > 0
  const mailKind = asksDoe && asksRelieving ? 'both' : asksDoe ? 'doe' : 'relieving'

  const mail = useMemo(() => {
    if (!hasMail) return null
    const vars = {
      name: draft.name.trim() || t('joining-checklist.blank.name'),
      company: draft.company.trim() || t('joining-checklist.blank.company'),
      hr: draft.hr.trim() || t('joining-checklist.blank.hr'),
      lwd: draft.lwd ? formatLongDate(draft.lwd, lang) : t('joining-checklist.blank.lwd'),
    }
    const subject = t(`joining-checklist.mail.subject.${mailKind}`, vars)
    const body = [
      t('joining-checklist.mail.greeting', vars),
      t('joining-checklist.mail.intro', vars),
      ...plan.mailAsks.map((ask) => t(`joining-checklist.mail.ask.${ask}`, vars)),
      t('joining-checklist.mail.signoff', vars),
    ].join('\n\n')
    return { subject, body, text: `${subject}\n\n${body}` }
  }, [hasMail, mailKind, plan.mailAsks, draft.name, draft.company, draft.hr, draft.lwd, lang, t])

  // Each term carries its short gloss the first time the answer uses it. The
  // hero glosses "date of exit" (when it asks for it), UAN (when it leads with
  // KYC) and Form 13 (always); a step glosses a term only when the hero did not.
  const stepText: Record<JoiningStepId, ReactNode> = {
    'mail-old-hr': (
      <a href="#joining-mail" className={linkCls}>
        {t('joining-checklist.step.mail')}
      </a>
    ),
    'link-kyc': (
      <>
        {t(hasMail ? 'joining-checklist.step.activate-uan' : 'epf-transfer.step.activate-uan')} {t('epf-transfer.step.kyc')}{' '}
        <a href={EPFO_MEMBER_PORTAL} className={linkCls} target="_blank" rel="noreferrer">
          {t('epf-transfer.portal')}
        </a>
      </>
    ),
    scans: (
      <>
        {t('bgv-prep.item.core-docs')} {BGV_CORE_DOCS.map((id) => t(`bgv-prep.doc.${id}`)).join(', ')}.{' '}
        <a href={toolHref(lang, 'bgv-prep')} className={linkCls}>
          {t('bgv-prep.title')}
        </a>
      </>
    ),
    'uan-day-1': t('epf-transfer.uan.line'),
    form13: (
      <>
        {t(asksDoe ? 'epf-transfer.step.form13' : 'joining-checklist.step.form13')} {t('epf-transfer.flag.prefer-transfer')}{' '}
        <a href={toolHref(lang, 'epf-transfer')} className={linkCls}>
          {t('epf-transfer.title')}
        </a>
        <span data-joining-claim-time className="mt-1 block">
          {t('joining-checklist.claimTime', { days: EPF_CLAIM_SETTLE_DAYS, gapDays: EPF_CLAIM_DEFICIENCY_DAYS })}
        </span>
      </>
    ),
  }

  return (
    <div data-tool="joining-checklist" className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:items-start">
      {/* The answer first on a phone, always, even arriving from a step page:
          there is no worked example here, so decision A does not apply and the
          form card deliberately does not span rows (DECISIONS, 2026-12-02). */}
      <div className="space-y-4 lg:col-start-2 lg:row-start-1">
        {/* The numbered list comes before the email: reviewers want the whole plan first (round 6). */}
        <ResultHeading />
        <ResultHero
          label={t('joining-checklist.hero.label')}
          verdict={t(hasMail ? `joining-checklist.hero.mail.${mailKind}` : 'joining-checklist.hero.kyc')}
        >
          <p className="text-[14px] leading-relaxed text-ink-soft">{t('joining-checklist.hero.after')}</p>
        </ResultHero>
        <Card className="space-y-3">
          <ol data-joining-steps className="list-decimal space-y-3 pl-5">
            {plan.steps.map((step, i) => (
              <li key={step.id} className={`leading-relaxed ${i === 0 ? 'text-[15px] font-semibold text-ink' : 'text-[14px] text-ink-soft'}`}>
                <span className="mb-0.5 block text-[12px] font-semibold uppercase tracking-[0.04em] text-ink-faint">
                  {t(`joining-checklist.when.${step.when}`)}
                </span>
                {stepText[step.id]}
              </li>
            ))}
          </ol>
          {plan.ifSlow && (
            <p data-joining-if-slow className="border-t border-line pt-3 text-[14px] leading-relaxed text-ink-soft">
              {t('joining-checklist.ifSlow')}
              {asksRelieving && (
                <>
                  {' '}
                  <a href={toolHref(lang, 'relieving-chaser')} className={linkCls}>
                    {t('joining-checklist.ifSlowLink')}
                  </a>
                  .
                </>
              )}
              {asksDoe && <> {t('joining-checklist.ifSlowDoe')}</>}
            </p>
          )}
          <Receipt ids={TOOL_SOURCES['joining-checklist']} className="border-t border-line pt-3" />
        </Card>
        {mail && (
          <Card className="space-y-3">
            <div id="joining-mail" data-joining-mail className="scroll-mt-20 space-y-3">
              <h3 className="text-[15px] font-semibold">{t('joining-checklist.mail.title')}</h3>
              <p className="text-[15px] font-semibold leading-relaxed">{mail.subject}</p>
              <pre className="whitespace-pre-wrap font-sans text-[15px] leading-relaxed">{mail.body}</pre>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <CopyButton text={mail.text} label={t('ui.copyEmail')} copiedLabel={t('ui.copied')} />
              {mail.text.includes('[') && <p className="text-[13px] text-ink-soft">{t('hr.expected-ctc.copyBlocked')}</p>}
            </div>
          </Card>
        )}
        <Disclaimer>{t('ui.disclaimer.guide')}</Disclaimer>
      </div>
      <Card className="space-y-3 lg:col-start-1 lg:row-start-1 lg:sticky lg:top-20">
        <h2 className="text-[18px] font-semibold leading-snug">{t('joining-checklist.formTitle')}</h2>
        <Select
          label={t('joining-checklist.pfExit')}
          hint={t('joining-checklist.pfExitHint')}
          value={draft.pfExitMarked}
          onChange={(v) => set({ pfExitMarked: v })}
          options={[
            { value: 'unsure', label: t('joining-checklist.pfExit.unsure') },
            { value: 'yes', label: t('joining-checklist.pfExit.yes') },
            { value: 'no', label: t('joining-checklist.pfExit.no') },
          ]}
        />
        <Toggle label={t('joining-checklist.relieving')} checked={draft.relievingInHand} onChange={(v) => set({ relievingInHand: v })} />
        {hasMail && (
          <div className="space-y-3 border-t border-line pt-3">
            <h3 className="text-[15px] font-semibold">{t('joining-checklist.mailFields')}</h3>
            <TextField label={t('joining-checklist.name')} value={draft.name} onChange={(v) => set({ name: v })} />
            <TextField label={t('relieving-chaser.company')} value={draft.company} onChange={(v) => set({ company: v })} />
            <TextField label={t('relieving-chaser.hr')} value={draft.hr} onChange={(v) => set({ hr: v })} />
            <DateField label={t('relieving-chaser.lwd')} value={draft.lwd} onChange={(v) => set({ lwd: v })} />
          </div>
        )}
      </Card>
      <NextStep className="lg:col-start-2" from="joining-checklist" />
    </div>
  )
}
