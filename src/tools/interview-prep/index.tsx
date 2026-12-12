import { useEffect, useMemo, useState } from 'react'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { TemplateCard, useCategoryLabel } from '../../components/PromptStudio'
import { Card, Select, TextArea, TextField } from '../../components/ui'
import { ShieldCheck } from '../../components/icons'
import { INTERVIEW_ROUNDS, INTERVIEW_TEMPLATES, JOB_POST_MAX_CHARS, type InterviewRound } from '../../prompts/interviewPrep'
import type { PromptContext } from '../../prompts/templates'
import type { Application } from '../../tracker/types'
import { load } from '../../tracker/store'
import { cardFor, INTERVIEW_PREP } from '../../lib/interviewPrepHref'
import { toolHref } from '../../lib/toolHref'
import { useT, type Lang } from '../../i18n'

/**
 * Interview prep (Kalpit, 2026-12-11): prompts for the person's own AI plus a
 * short checklist, not a question bank. Opens empty (PRODUCT.md rule 1); the
 * prompts read in generic wording until a company or role is typed. A tracker
 * card can open it with `?card=<id>`: company and role are then read from the
 * tracker store on this device. This page writes nothing to storage, and the
 * job description lives only in the textarea.
 */
export default function InterviewPrepTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current={INTERVIEW_PREP}>
      <Body lang={lang} />
    </IslandRoot>
  )
}

const CHATGPT = 'https://chatgpt.com/'
const GEMINI = 'https://gemini.google.com/app'
const LINK = 'inline-flex min-h-[44px] items-center justify-center rounded-xl border border-line px-4 font-semibold hover:border-line-strong'
const CHECKS = ['research', 'stories', 'intro', 'ctc', 'setup'] as const

function Body({ lang }: { lang: Lang }) {
  const t = useT()
  const categoryLabel = useCategoryLabel()
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [round, setRound] = useState<InterviewRound | ''>('')
  const [jobPost, setJobPost] = useState('')
  const [fromCard, setFromCard] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // After hydration only: the server-rendered page cannot know the query string or the board.
  useEffect(() => {
    const card = cardFor(load(), window.location.search)
    if (!card) return
    setCompany(card.company)
    setRole(card.role)
    setFromCard(card.company)
  }, [])

  const ctx: PromptContext = useMemo(() => {
    const app: Application | undefined =
      company.trim() || role.trim()
        ? { id: 'typed', company: company.trim(), role: role.trim(), stage: 'interviewing', createdAt: '', updatedAt: '' }
        : undefined
    return { app, round: round || undefined, jobPost: jobPost.slice(0, JOB_POST_MAX_CHARS), lang }
  }, [company, role, round, jobPost, lang])

  const onCopy = (id: string, prompt: string) => {
    navigator.clipboard.writeText(prompt).catch(() => {
      /* clipboard permission denied: the prompt is still readable under "See the prompt" */
    })
    setCopiedId(id)
    window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 2000)
  }

  return (
    <div data-tool={INTERVIEW_PREP} className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:items-start">
      <Card className="space-y-3">
        <h2 className="text-base font-bold">{t('interview-prep.formTitle')}</h2>
        {fromCard && (
          <p role="status" data-from-card className="text-[14px] text-ink-soft">
            {t('interview-prep.fromCard', { company: fromCard })}
          </p>
        )}
        <TextField label={t('interview-prep.company')} value={company} onChange={(v) => setCompany(v.slice(0, 120))} placeholder={t('interview-prep.companyPlaceholder')} />
        <TextField label={t('interview-prep.role')} value={role} onChange={(v) => setRole(v.slice(0, 120))} placeholder={t('interview-prep.rolePlaceholder')} />
        <Select
          label={t('interview-prep.round')}
          value={round}
          onChange={setRound}
          options={[
            { value: '' as const, label: t('interview-prep.round.none') },
            ...INTERVIEW_ROUNDS.map((r) => ({ value: r, label: t(`interview-prep.round.${r}`) })),
          ]}
        />
        <TextArea label={t('interview-prep.jd')} hint={t('interview-prep.jdHint')} value={jobPost} onChange={setJobPost} rows={5} />
        <p className="flex gap-2 text-[14px] leading-relaxed text-ink-soft">
          <ShieldCheck size={16} className="mt-[3px] shrink-0 text-leaf" />
          <span>{t('interview-prep.trust')}</span>
        </p>
      </Card>

      <div className="space-y-4">
        <Card className="space-y-3">
          <h2 className="text-[20px] font-bold leading-tight">{t('interview-prep.promptsTitle')}</h2>
          <p className="text-[14px] leading-relaxed text-ink-soft" data-prompts-state>
            {ctx.app ? t('interview-prep.promptsHow') : t('interview-prep.promptsGeneric')}
          </p>
          <div className="flex flex-wrap gap-2 text-[14px]">
            <a href={CHATGPT} target="_blank" rel="noreferrer" className={LINK}>
              {t('interview-prep.openChatgpt')}
            </a>
            <a href={GEMINI} target="_blank" rel="noreferrer" className={LINK}>
              {t('interview-prep.openGemini')}
            </a>
          </div>
          <p className="text-[13px] leading-relaxed text-ink-soft">{t('interview-prep.notQuestions')}</p>
        </Card>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2" data-interview-prompts>
          {INTERVIEW_TEMPLATES.map((template) => (
            <TemplateCard
              key={template.id}
              template={template}
              categoryLabel={categoryLabel}
              ctx={ctx}
              copied={copiedId === template.id}
              onCopy={(prompt) => onCopy(template.id, prompt)}
            />
          ))}
        </div>

        <div data-before-call>
          <Card className="space-y-2">
            <h2 className="text-[18px] font-bold">{t('interview-prep.checkTitle')}</h2>
            <p className="text-[14px] text-ink-soft">{t('interview-prep.checkLead')}</p>
            <ol className="list-decimal space-y-2 pl-5 text-[15px] leading-relaxed">
              {CHECKS.map((k) => (
                <li key={k}>
                  {t(`interview-prep.check.${k}`)}
                  {k === 'ctc' && (
                    <>
                      {' '}
                      <a href={toolHref(lang, 'expected-ctc')} data-expected-ctc className="font-semibold underline underline-offset-4">
                        {t('interview-prep.check.ctcLink')}
                      </a>
                    </>
                  )}
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <NextStep from="interview-prep" />
      </div>
    </div>
  )
}
