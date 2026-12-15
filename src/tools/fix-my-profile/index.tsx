import { useMemo, useRef, useState } from 'react'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { Button, Card, CopyButton, TextArea, TextField } from '../../components/ui'
import { ShieldCheck } from '../../components/icons'
import { cleanJobPost, cleanResume, JOB_POST_MAX_CHARS, resumeProblem, ROLE_MAX_CHARS } from '../../engine/profileFix'
import { profilePrompt } from '../../prompts/profileFix'
import { readResumeFile } from '../../lib/resumeFile'
import { AnswerSteps } from './AnswerSteps'
import { ResumeCard } from './ResumeCard'
import { useT, type Lang } from '../../i18n'

/**
 * The profile fixer (decided 2026-11-26; own-AI mode 2026-12-03). A resume in,
 * a ready prompt out, for the person's own ChatGPT or Gemini: free models we
 * could host scored 5/10 in the launch eval, a strong model 8/10 with the same
 * rules. This page sends nothing. Nothing is saved on the device either: a
 * resume is not the kind of text to leave in a browser that may belong to an
 * employer, so this tool has no storage key.
 */
export default function FixMyProfileTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="fix-my-profile">
      <Body lang={lang} />
    </IslandRoot>
  )
}

const CHATGPT = 'https://chatgpt.com/'
const GEMINI = 'https://gemini.google.com/app'

// 'break': back after a career break (persona walk, 2026-12-16), not the same answer as a recent layoff.
type NoticeChoice = 'none' | 'break' | 'short' | 'sixty' | 'ninety'
const NOTICE_CHOICES: NoticeChoice[] = ['none', 'break', 'short', 'sixty', 'ninety']

function Body({ lang }: { lang: Lang }) {
  const t = useT()
  const [resume, setResume] = useState('')
  const [role, setRole] = useState('')
  const [jobPost, setJobPost] = useState('')
  const [ready, setReady] = useState(false)
  const [fileNote, setFileNote] = useState<{ ok: boolean; text: string } | null>(null)
  const [reading, setReading] = useState<string | null>(null)
  // Words that may be the name, from the file: kept only while the text is the file's.
  const [hints, setHints] = useState<string[]>([])
  const resultRef = useRef<HTMLDivElement>(null)

  const cleaned = useMemo(() => cleanResume(resume, { hints }), [resume, hints])
  const problem = resumeProblem(cleaned.text)
  const prompt = profilePrompt({
    resume: cleaned.text,
    role: role.trim(),
    jobPost: cleanJobPost(jobPost).slice(0, JOB_POST_MAX_CHARS),
    lang,
  })

  const removedLine = cleaned.removed
    .map((r) =>
      r.count === 1 && ['phone', 'email', 'link'].includes(r.kind)
        ? t(`fix-my-profile.removed.${r.kind}.one`)
        : t(`fix-my-profile.removed.${r.kind}`, { n: r.count }),
    )
    .join(', ')

  const make = () => {
    if (problem) return
    setReady(true)
    window.requestAnimationFrame(() => resultRef.current?.focus())
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    setReading(t('fix-my-profile.file.reading'))
    setFileNote(null)
    const out = await readResumeFile(file, (page, pages) =>
      setReading(pages === 0 ? t('fix-my-profile.file.scanStart') : t('fix-my-profile.file.scanPage', { page, pages })),
    )
    setReading(null)
    if ('text' in out) {
      setResume(out.text)
      setHints(out.hints)
      setFileNote({ ok: true, text: t(out.scanned ? 'fix-my-profile.file.okScan' : 'fix-my-profile.file.ok', { name: file.name }) })
    } else {
      setFileNote({ ok: false, text: t(`fix-my-profile.file.${out.problem}`) })
    }
  }

  const problemText =
    resume.trim() === '' ? null : problem === 'tooShort' ? t('fix-my-profile.tooShort') : problem === 'tooLong' ? t('fix-my-profile.tooLong') : null

  return (
    <div data-tool="fix-my-profile" className="mx-auto max-w-2xl space-y-4">
      <Card className="space-y-3">
        <TextArea
          label={t('fix-my-profile.resume')}
          hint={t('fix-my-profile.resumeHint')}
          value={resume}
          onChange={(v) => {
            setResume(v)
            setFileNote(null)
          }}
          rows={8}
        />
        <div className="flex flex-wrap items-center gap-2 text-[14px]">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center font-semibold text-ink underline underline-offset-4">
            {t('fix-my-profile.file.pick')}
            <input
              type="file"
              accept=".pdf,.docx,.txt,.jpg,.jpeg,.png,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,image/jpeg,image/png,image/webp"
              disabled={reading !== null}
              className="sr-only"
              data-resume-file
              onChange={(e) => {
                void onFile(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
          {reading && (
            <span role="status" className="text-ink-soft" data-file-reading>
              {reading}
            </span>
          )}
          {fileNote && (
            <span role="status" className={fileNote.ok ? 'text-ink-soft' : 'font-semibold text-alarm'}>
              {fileNote.text}
            </span>
          )}
        </div>
        {removedLine && (
          <p data-removed className="text-[14px] text-ink-soft">
            {t('fix-my-profile.removedLead', { list: removedLine })}
          </p>
        )}
        {problemText && <p className="text-[14px] font-semibold text-alarm">{problemText}</p>}
        <TextField
          label={t('fix-my-profile.role')}
          hint={t('fix-my-profile.roleHint')}
          value={role}
          onChange={(v) => setRole(v.slice(0, ROLE_MAX_CHARS))}
          placeholder={t('fix-my-profile.rolePlaceholder')}
        />
        <p className="flex gap-2 text-[14px] leading-relaxed text-ink-soft">
          <ShieldCheck size={16} className="mt-[3px] shrink-0 text-leaf" />
          <span>{t('fix-my-profile.trust')}</span>
        </p>
        <Button className="w-full" aria-disabled={problem !== null} onClick={make} data-fix-go>
          {t('fix-my-profile.go')}
        </Button>
      </Card>

      <div ref={resultRef} tabIndex={-1} className="space-y-4 outline-none" aria-live="polite">
        {ready && !problem && <PromptCard prompt={prompt} jobPost={jobPost} onJobPost={setJobPost} />}
      </div>
      {/* PRODUCT.md rule 9: one next thing, but only once there is a result. */}
      <NextStep from="fix-my-profile" hidden={!ready || problem !== null} />
    </div>
  )
}

const LINK = 'inline-flex min-h-[44px] items-center justify-center rounded-xl border border-line px-4 font-semibold hover:border-line-strong'

function PromptCard({ prompt, jobPost, onJobPost }: { prompt: string; jobPost: string; onJobPost: (v: string) => void }) {
  const t = useT()
  return (
    <div data-fix-result className="space-y-4">
      <Card className="space-y-3">
        <h2 className="text-[22px] font-bold leading-tight">{t('fix-my-profile.prompt.title')}</h2>
        <ol className="list-decimal space-y-1 pl-5 text-[15px]">
          <li>{t('fix-my-profile.prompt.step1')}</li>
          <li>{t('fix-my-profile.prompt.step2')}</li>
        </ol>
        <CopyButton text={prompt} label={t('fix-my-profile.prompt.copy')} copiedLabel={t('ui.copied')} />
        <div className="flex flex-wrap gap-2">
          <a href={CHATGPT} target="_blank" rel="noreferrer" className={LINK} data-open-ai="chatgpt">
            {t('fix-my-profile.prompt.openChatgpt')}
          </a>
          <a href={GEMINI} target="_blank" rel="noreferrer" className={LINK} data-open-ai="gemini">
            {t('fix-my-profile.prompt.openGemini')}
          </a>
        </div>
        <details className="text-[14px]">
          <summary className="min-h-[44px] cursor-pointer py-2 font-semibold">{t('fix-my-profile.prompt.show')}</summary>
          <pre data-fix-prompt className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-paper p-3 text-[13px]">
            {prompt}
          </pre>
        </details>
      </Card>

      <AnswerSteps />
      <ResumeCard />

      <Card className="space-y-2">
        <h3 className="text-[16px] font-bold">{t('fix-my-profile.result.whereTitle')}</h3>
        <ol className="list-decimal space-y-1 pl-5 text-[15px]">
          <li>{t('fix-my-profile.result.where1')}</li>
          <li>{t('fix-my-profile.result.where2')}</li>
          <li>{t('fix-my-profile.result.where3')}</li>
        </ol>
        <a
          href="https://www.naukri.com/mnjuser/profile"
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-[44px] items-center font-semibold underline underline-offset-4"
        >
          {t('fix-my-profile.result.openNaukri')}
        </a>
      </Card>

      <AddOns jobPost={jobPost} onJobPost={onJobPost} />
    </div>
  )
}

function AddOns({ jobPost, onJobPost }: { jobPost: string; onJobPost: (v: string) => void }) {
  const t = useT()
  const [open, setOpen] = useState<'job' | 'notice' | null>(null)
  const [notice, setNotice] = useState<NoticeChoice | null>(null)
  // The link only, never the person's resume: nothing they typed goes into a URL.
  const site = ((import.meta.env.SITE as string | undefined) ?? (typeof window === 'undefined' ? '' : window.location.origin)).replace(/\/$/, '')
  const share = `https://wa.me/?text=${encodeURIComponent(t('fix-my-profile.share.text', { url: `${site}/fix-my-profile/` }))}`

  const toggle = (k: 'job' | 'notice') => setOpen((o) => (o === k ? null : k))
  const chip = 'w-full rounded-xl border border-line px-3 py-3 text-left font-semibold hover:border-line-strong'

  return (
    <Card className="space-y-3">
      <h3 className="text-[16px] font-bold">{t('fix-my-profile.more.title')}</h3>

      {/* First: people on a long notice said this is the question that loses them calls. */}
      <button type="button" className={chip} aria-expanded={open === 'notice'} onClick={() => toggle('notice')}>
        {t('fix-my-profile.more.notice')}
      </button>
      {open === 'notice' && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('fix-my-profile.notice.label')}>
            {NOTICE_CHOICES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={notice === c}
                onClick={() => setNotice(c)}
                className={`min-h-[44px] rounded-full border px-4 ${notice === c ? 'border-ink bg-ink text-white' : 'border-line'}`}
              >
                {t(`fix-my-profile.notice.${c}`)}
              </button>
            ))}
          </div>
          {notice && (
            <div className="space-y-2 rounded-xl bg-paper p-3">
              <p className="text-[15px]">“{t(`fix-my-profile.notice.${notice}.line`)}”</p>
              <p className="text-[14px] text-ink-soft">{t(`fix-my-profile.notice.${notice}.tip`)}</p>
              <CopyButton text={t(`fix-my-profile.notice.${notice}.line`)} label={t('ui.copy')} copiedLabel={t('ui.copied')} />
            </div>
          )}
        </div>
      )}

      <button type="button" className={chip} aria-expanded={open === 'job'} onClick={() => toggle('job')}>
        {t('fix-my-profile.more.job')}
      </button>
      {open === 'job' && (
        <div className="space-y-2">
          <TextArea label={t('fix-my-profile.more.jobLabel')} hint={t('fix-my-profile.more.jobHint')} value={jobPost} onChange={onJobPost} rows={6} />
        </div>
      )}

      <a
        href={share}
        target="_blank"
        rel="noreferrer"
        data-fix-share
        className="inline-flex min-h-[44px] items-center font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink"
      >
        {t('fix-my-profile.share.cta')}
      </a>
    </Card>
  )
}
