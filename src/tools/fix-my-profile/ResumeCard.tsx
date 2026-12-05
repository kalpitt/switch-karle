import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button, Card, CopyButton, TextArea, TextField } from '../../components/ui'
import { buildResume, type Details } from '../../engine/resumeFile'
import { useT } from '../../i18n'

/**
 * The resume file, made on the phone (option C, decided 2026-12-05). The
 * person asks their AI for the whole resume, pastes it here and types the
 * details the AI never saw; the page fills them in and prints a clean page,
 * which the phone saves as PDF. Nothing is sent or saved: the details live in
 * memory while the page is open.
 */

/** What the person sends their AI. English: it is a message for a model, like the prompt. */
export const ASK_FOR_RESUME = 'Write my whole resume with the same rules, leaving [Name], [Phone] and [Email] for me to fill in.'

const EMPTY: Details = { name: '', phone: '', email: '', city: '' }

export function ResumeCard() {
  const t = useT()
  const [text, setText] = useState('')
  const [details, setDetails] = useState<Details>(EMPTY)
  const doc = useMemo(() => buildResume(text, details), [text, details])
  const set = (k: keyof Details) => (v: string) => setDetails((d) => ({ ...d, [k]: v.slice(0, 80) }))

  const save = () => {
    const title = document.title
    document.title = details.name.trim() ? `${details.name.trim()} Resume` : 'Resume'
    document.body.classList.add('print-resume')
    const done = () => {
      document.body.classList.remove('print-resume')
      document.title = title
      window.removeEventListener('afterprint', done)
    }
    window.addEventListener('afterprint', done)
    window.print()
  }

  return (
    <div data-fix-resume>
      <Card className="space-y-3">
        <h3 className="text-[16px] font-bold">{t('fix-my-profile.resume.title')}</h3>
        <p className="text-[15px] leading-relaxed text-ink-soft">{t('fix-my-profile.resume.intro')}</p>
        <p className="rounded-xl bg-paper p-3 text-[14px]">{ASK_FOR_RESUME}</p>
        <CopyButton text={ASK_FOR_RESUME} label={t('fix-my-profile.resume.copyAsk')} copiedLabel={t('ui.copied')} />
        <TextArea label={t('fix-my-profile.resume.paste')} value={text} onChange={setText} rows={5} />
        {text.trim() !== '' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label={t('fix-my-profile.resume.name')} value={details.name} onChange={set('name')} />
            <TextField label={t('fix-my-profile.resume.phone')} value={details.phone} onChange={set('phone')} />
            <TextField label={t('fix-my-profile.resume.email')} value={details.email} onChange={set('email')} />
            <TextField label={t('fix-my-profile.resume.city')} value={details.city} onChange={set('city')} />
          </div>
        )}
        {text.trim() !== '' && doc.blanks.length > 0 && (
          <p role="status" className="text-[14px] font-semibold text-amberflag" data-resume-blanks>
            {t('fix-my-profile.resume.blanks', { list: doc.blanks.join(', ') })}
          </p>
        )}
        {text.trim() !== '' && (
          <>
            <Button className="w-full" onClick={save} data-resume-save>
              {t('fix-my-profile.resume.save')}
            </Button>
            <p className="text-[14px] leading-relaxed text-ink-soft">{t('fix-my-profile.resume.saveHint')}</p>
          </>
        )}
      </Card>
      {/* The page that prints: a direct child of <body>, shown only while printing (index.css, .print-resume). */}
      {/* Only after typing, so the server render never meets the portal. */}
      {typeof document !== 'undefined' &&
        text.trim() !== '' &&
        createPortal(
          <article data-print-resume className="resume-print">
            {doc.blocks.map((b, i) =>
              b.kind === 'name' ? (
                <h1 key={i}>{b.text}</h1>
              ) : b.kind === 'contact' ? (
                <p key={i} className="resume-contact">
                  {b.text}
                </p>
              ) : b.kind === 'heading' ? (
                <h2 key={i}>{b.text}</h2>
              ) : b.kind === 'role' ? (
                <p key={i} className="resume-role">
                  {b.text}
                </p>
              ) : b.kind === 'item' ? (
                <p key={i} className="resume-item">
                  {b.text}
                </p>
              ) : b.kind === 'gap' ? null : (
                <p key={i}>{b.text}</p>
              ),
            )}
          </article>,
          document.body,
        )}
    </div>
  )
}
