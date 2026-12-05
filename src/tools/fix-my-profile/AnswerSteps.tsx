import { useMemo, useState } from 'react'
import { Button, Card, CopyButton, TextArea } from '../../components/ui'
import { PART_LIMITS, PASTE_PARTS, readAnswer, type PartId } from '../../engine/profileAnswer'
import { useT } from '../../i18n'

/**
 * Option C of the round trip (decided 2026-12-05): the person pastes the AI's
 * whole answer back and gets one step per profile field: the text, Copy, where
 * it goes, a character count against the site's limit, and a Done tick. The
 * answer stays readable in the AI app for anyone who never comes back. Nothing
 * is sent or kept: the ticks live only while the page is open.
 */

const NAUKRI = 'https://www.naukri.com/mnjuser/profile'
const LINKEDIN = 'https://www.linkedin.com/in/me/'

const LINK = 'inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-line px-4 font-semibold hover:border-line-strong'

export function AnswerSteps() {
  const t = useT()
  const [pasted, setPasted] = useState('')
  const [done, setDone] = useState<Set<PartId>>(new Set())
  const answer = useMemo(() => readAnswer(pasted), [pasted])
  const steps = PASTE_PARTS.filter((id) => answer.parts[id] !== undefined)
  const current = steps.find((id) => !done.has(id))
  const doneCount = steps.filter((id) => done.has(id)).length

  const mark = (id: PartId, on: boolean) =>
    setDone((d) => {
      const next = new Set(d)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })

  return (
    <div data-fix-answer>
    <Card className="space-y-3">
      <h3 className="text-[16px] font-bold">{t('fix-my-profile.answer.title')}</h3>
      <TextArea
        label={t('fix-my-profile.answer.label')}
        hint={t('fix-my-profile.answer.hint')}
        value={pasted}
        onChange={(v) => {
          setPasted(v)
          setDone(new Set())
        }}
        rows={4}
      />
      {pasted.trim() !== '' && answer.found === 0 && (
        <p role="status" className="text-[14px] font-semibold text-alarm">
          {t('fix-my-profile.answer.notFound')}
        </p>
      )}
      {answer.found > 0 && answer.found < PASTE_PARTS.length && (
        <p role="status" className="text-[14px] text-ink-soft">
          {t('fix-my-profile.answer.partial', { found: answer.found, total: PASTE_PARTS.length })}
        </p>
      )}

      {steps.length > 0 && (
        <div className="space-y-3" data-fix-steps>
          <div className="flex items-center gap-3">
            <h4 className="text-[18px] font-bold">{t('fix-my-profile.steps.title')}</h4>
            <span className="ml-auto text-[14px] text-ink-soft" data-steps-progress>
              {t('fix-my-profile.steps.progress', { done: doneCount, total: steps.length })}
            </span>
          </div>
          <div className="h-[6px] overflow-hidden rounded-full bg-line" aria-hidden="true">
            <div className="h-full bg-leaf" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
          </div>
          {steps.map((id, i) =>
            done.has(id) ? (
              <div key={id} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2">
                <span className="text-[15px] text-ink-soft line-through">
                  {i + 1} · {t(`fix-my-profile.part.${id}`)}
                </span>
                <button type="button" className="ml-auto min-h-[44px] text-[14px] font-semibold underline underline-offset-4" onClick={() => mark(id, false)}>
                  {t('fix-my-profile.steps.undo')}
                </button>
              </div>
            ) : id === current ? (
              <Step key={id} id={id} n={i + 1} total={steps.length} text={answer.parts[id]!} rewrites={answer.rewrites} onDone={() => mark(id, true)} />
            ) : (
              <div key={id} className="rounded-xl border border-line px-3 py-3 text-[15px] text-ink-soft">
                {i + 1} · {t(`fix-my-profile.part.${id}`)}
              </div>
            ),
          )}
          {current === undefined && (
            <p role="status" className="rounded-xl bg-leaf-soft p-3 text-[15px] font-semibold text-leaf">
              {t('fix-my-profile.steps.allDone')}
            </p>
          )}
        </div>
      )}
    </Card>
    </div>
  )
}

function Step({
  id,
  n,
  total,
  text,
  rewrites,
  onDone,
}: {
  id: PartId
  n: number
  total: number
  text: string
  rewrites: { before: string; after: string; ask: string }[]
  onDone: () => void
}) {
  const t = useT()
  const max = PART_LIMITS[id]
  const chars = [...text].length
  const linkedin = id === 'linkedinHeadline' || id === 'linkedinAbout'
  return (
    <div className="space-y-3 rounded-2xl border-2 border-ink p-4" data-step={id}>
      <p className="text-[13px] font-bold uppercase text-ink-faint">{t('fix-my-profile.steps.stepOf', { n, total })}</p>
      <h5 className="text-[19px] font-bold leading-tight">{t(`fix-my-profile.part.${id}`)}</h5>
      {id === 'rewrites' ? (
        <div className="space-y-3">
          {rewrites.map((r, i) => (
            <div key={i} className="space-y-2 rounded-xl bg-paper p-3">
              <p className="text-[13px] text-ink-soft">
                <b>{t('fix-my-profile.steps.oldLine')}:</b> {r.before}
              </p>
              <p className="text-[15px]">
                <b>{t('fix-my-profile.steps.newLine')}:</b> {r.after}
              </p>
              {r.ask && <p className="text-[13px] text-ink-soft">{r.ask}</p>}
              <CopyButton text={r.after} label={t('fix-my-profile.steps.copy')} copiedLabel={t('ui.copied')} />
            </div>
          ))}
        </div>
      ) : (
        <>
          <p className="whitespace-pre-wrap rounded-xl bg-paper p-3 text-[15px] leading-relaxed" data-step-text>
            {text}
          </p>
          <p className={`text-[13px] ${max && chars > max ? 'font-semibold text-alarm' : 'text-ink-soft'}`}>
            {max
              ? t(chars > max ? 'fix-my-profile.steps.charsOver' : 'fix-my-profile.steps.charsFit', { n: chars, max })
              : t('fix-my-profile.steps.chars', { n: chars })}
          </p>
          <CopyButton text={text} label={t('fix-my-profile.steps.copy')} copiedLabel={t('ui.copied')} />
        </>
      )}
      <p className="text-[14px] leading-relaxed text-ink-soft">{t(`fix-my-profile.where.${id}`)}</p>
      <div className="flex flex-wrap gap-2">
        <a href={linkedin ? LINKEDIN : NAUKRI} target="_blank" rel="noreferrer" className={LINK}>
          {t(linkedin ? 'fix-my-profile.steps.openLinkedin' : 'fix-my-profile.result.openNaukri')}
        </a>
        <Button variant="secondary" className="flex-1" onClick={onDone} data-step-done>
          {t('fix-my-profile.steps.done')}
        </Button>
      </div>
    </div>
  )
}
