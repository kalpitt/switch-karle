import { useEffect, useMemo, useState } from 'react'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { PrivacyLine } from '../../components/PrivacyLine'
import { Button, Card, CopyButton, Disclaimer, ResultHeading, ResultHero, Select, TextField, VerdictBanner, useAsking } from '../../components/ui'
import { useT, type Lang } from '../../i18n'
import { buildMessage, fitsNote, noteLength, NOTE_LIMIT, TIES, type Tie } from './messages'
import { addPerson, EMPTY_DRAFT, loadDraft, removePerson, saveDraft, STATUSES, updatePerson, type Draft, type Status } from './store'

/** Opened by the person's own tap, never fetched or automated (PRODUCT.md rule 14). */
const LINKEDIN = 'https://www.linkedin.com/'

const LINK = 'inline-flex min-h-[44px] items-center font-semibold underline underline-offset-4'

export default function ReferralFinderTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="referral-finder">
      <Body />
    </IslandRoot>
  )
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

const BLANK_PERSON = { name: '', tie: 'colleague' as Tie, status: 'not-asked' as Status, note: '' }

function Body() {
  const t = useT()
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [hydrated, setHydrated] = useState(false)
  const [adding, setAdding] = useState(BLANK_PERSON)
  const [pickedId, setPickedId] = useState('')
  const [tie, setTie] = useState<Tie>('colleague')

  useEffect(() => {
    setDraft(loadDraft())
    setHydrated(true)
  }, [])

  // Echo on mount like every tool: storage skips the echo of a boot read that found nothing.
  useEffect(() => {
    if (!hydrated) return
    saveDraft(draft)
  }, [draft, hydrated])

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))
  const company = draft.company.trim()
  const waiting = !company
  const asking = useAsking(waiting, hydrated)

  const picked = draft.people.find((p) => p.id === pickedId)
  const message = useMemo(
    () =>
      buildMessage(t, tie, {
        company: draft.company,
        role: draft.role,
        name: picked?.name ?? '',
        shared: tie === 'colleague' ? draft.pastCompany : draft.college,
        job: draft.job,
      }),
    [t, tie, draft.company, draft.role, draft.pastCompany, draft.college, draft.job, picked?.name],
  )
  const blanks = message.includes('[')
  const count = noteLength(message)

  const pick = (id: string) => {
    setPickedId(id)
    const person = draft.people.find((p) => p.id === id)
    if (person) setTie(person.tie)
  }
  const add = () => {
    setDraft((d) => addPerson(d, adding, newId()))
    setAdding((a) => ({ ...BLANK_PERSON, tie: a.tie }))
  }

  const tieOptions = TIES.map((value) => ({ value, label: t(`referral-finder.tie.${value}`) }))
  const statusOptions = STATUSES.map((value) => ({ value, label: t(`referral-finder.status.${value}`) }))
  const asked = draft.people.filter((p) => p.status !== 'not-asked').length
  const referred = draft.people.filter((p) => p.status === 'referred').length

  return (
    <div data-tool="referral-finder" data-asking={asking ? '' : undefined} className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        {waiting ? (
          <ResultHero label={t('referral-finder.hero')} waiting={t('referral-finder.waiting')} />
        ) : (
          <>
            <VerdictBanner>{t('referral-finder.verdict')}</VerdictBanner>

            <Card className="space-y-3">
              <h2 className="text-[15px] font-semibold">{t('referral-finder.steps.title')}</h2>
              <ol data-steps className="list-decimal space-y-2 pl-5 text-[14px] leading-relaxed">
                <li>{t('referral-finder.step.search', { company })}</li>
                <li>{t('referral-finder.step.current', { company })}</li>
                {draft.pastCompany.trim() && <li>{t('referral-finder.step.past', { past: draft.pastCompany.trim() })}</li>}
                {draft.college.trim() && <li>{t('referral-finder.step.school', { college: draft.college.trim() })}</li>}
                {!draft.pastCompany.trim() && !draft.college.trim() && <li>{t('referral-finder.step.noShared')}</li>}
                <li>{t('referral-finder.step.degree')}</li>
                <li>{t('referral-finder.step.add')}</li>
              </ol>
              <a href={LINKEDIN} target="_blank" rel="noreferrer" className={LINK} data-open-linkedin>
                {t('referral-finder.steps.open')}
              </a>
              <p className="text-[13px] leading-relaxed text-ink-soft">{t('referral-finder.steps.source')}</p>
            </Card>

            <Card className="space-y-3">
              <div data-referral-message className="space-y-3">
                <h2 className="text-[15px] font-semibold">{t('referral-finder.msg.title')}</h2>
                {draft.people.length > 0 && (
                  <Select
                    label={t('referral-finder.msg.for')}
                    value={pickedId}
                    onChange={pick}
                    options={[
                      { value: '', label: t('referral-finder.msg.forNone') },
                      ...draft.people.map((p) => ({ value: p.id, label: p.name })),
                    ]}
                  />
                )}
                <Select label={t('referral-finder.msg.tie')} value={tie} onChange={setTie} options={tieOptions} />
                <pre className="whitespace-pre-wrap font-sans text-[15px] leading-relaxed">{message}</pre>
                <CopyButton text={message} label={t('referral-finder.msg.copy')} copiedLabel={t('ui.copied')} />
                {blanks && <p className="text-[13px] text-ink-soft">{t('referral-finder.msg.blanks')}</p>}
                {tie === 'stranger' ? (
                  <div className="space-y-2 text-[14px] leading-relaxed">
                    <p data-note-count className={fitsNote(message) ? 'text-ink-soft' : 'font-semibold text-amberflag'}>
                      {fitsNote(message)
                        ? t('referral-finder.note.count', { n: count, limit: NOTE_LIMIT })
                        : t('referral-finder.note.over', { n: count, limit: NOTE_LIMIT })}
                    </p>
                    <p className="text-ink-soft">{t('referral-finder.note.howto')}</p>
                    <p className="text-ink-soft">{t('referral-finder.note.honest')}</p>
                  </div>
                ) : (
                  <div>
                    <h3 className="text-[14px] font-semibold">{t('referral-finder.attach.title')}</h3>
                    <ul data-attach className="mt-1 list-disc space-y-1 pl-5 text-[14px] leading-relaxed text-ink-soft">
                      <li>{t('referral-finder.attach.job')}</li>
                      <li>{t('referral-finder.attach.resume')}</li>
                      <li>{t('referral-finder.attach.pitch')}</li>
                    </ul>
                  </div>
                )}
              </div>
            </Card>
          </>
        )}

        <Card className="space-y-3">
          <div data-people className="space-y-3">
            <h2 className="text-[15px] font-semibold">{t('referral-finder.list.title')}</h2>
            {draft.people.length === 0 ? (
              <p className="text-[14px] leading-relaxed text-ink-soft">{t('referral-finder.list.empty')}</p>
            ) : (
              <>
                <p className="text-[14px] text-ink-soft">
                  {t('referral-finder.list.summary', { total: draft.people.length, asked, referred })}
                </p>
                <ul className="space-y-3">
                  {draft.people.map((p) => (
                    <li key={p.id} data-person className="space-y-2 rounded-xl border border-line p-3">
                      <p className="text-[15px] font-semibold">
                        {p.name} <span className="font-normal text-ink-soft">· {t(`referral-finder.tie.${p.tie}`)}</span>
                      </p>
                      {p.note && <p className="text-[14px] text-ink-soft">{p.note}</p>}
                      <Select
                        label={t('referral-finder.list.statusOf', { name: p.name })}
                        value={p.status}
                        onChange={(status) => setDraft((d) => updatePerson(d, p.id, { status }))}
                        options={statusOptions}
                      />
                      <div className="flex flex-wrap gap-2">
                        {!waiting && (
                          <Button variant="secondary" size="sm" onClick={() => pick(p.id)}>
                            {t('referral-finder.list.write')}
                          </Button>
                        )}
                        <Button
                          variant="secondary"
                          size="sm"
                          aria-label={t('referral-finder.list.removeOf', { name: p.name })}
                          onClick={() => {
                            if (pickedId === p.id) setPickedId('')
                            setDraft((d) => removePerson(d, p.id))
                          }}
                        >
                          {t('referral-finder.list.remove')}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div className="space-y-3 border-t border-line pt-3">
              <h3 className="text-[14px] font-semibold">{t('referral-finder.list.addTitle')}</h3>
              <TextField
                label={t('referral-finder.list.name')}
                placeholder={t('referral-finder.list.name.ph')}
                value={adding.name}
                onChange={(name) => setAdding((a) => ({ ...a, name }))}
              />
              <Select label={t('referral-finder.list.tie')} value={adding.tie} onChange={(v) => setAdding((a) => ({ ...a, tie: v }))} options={tieOptions} />
              <Select
                label={t('referral-finder.list.status')}
                value={adding.status}
                onChange={(v) => setAdding((a) => ({ ...a, status: v }))}
                options={statusOptions}
              />
              <TextField
                label={t('referral-finder.list.note')}
                placeholder={t('referral-finder.list.note.ph')}
                value={adding.note}
                onChange={(note) => setAdding((a) => ({ ...a, note }))}
              />
              <Button variant="secondary" onClick={add} disabled={!adding.name.trim()}>
                {t('referral-finder.list.add')}
              </Button>
            </div>
          </div>
        </Card>
        <Disclaimer>{t('referral-finder.disclaimer')}</Disclaimer>
      </div>
      <Card className="space-y-3 lg:row-span-2 lg:sticky lg:top-20">
        <h2 className="text-[18px] font-semibold leading-snug">{t('referral-finder.formTitle')}</h2>
        <PrivacyLine />
        <TextField label={t('referral-finder.company')} placeholder={t('referral-finder.company.ph')} value={draft.company} onChange={(v) => set({ company: v })} />
        <TextField label={t('referral-finder.role')} placeholder={t('referral-finder.role.ph')} value={draft.role} onChange={(v) => set({ role: v })} />
        <TextField label={t('referral-finder.college')} placeholder={t('referral-finder.college.ph')} value={draft.college} onChange={(v) => set({ college: v })} />
        <TextField label={t('referral-finder.past')} placeholder={t('referral-finder.past.ph')} value={draft.pastCompany} onChange={(v) => set({ pastCompany: v })} />
        <TextField label={t('referral-finder.job')} placeholder={t('referral-finder.job.ph')} value={draft.job} onChange={(v) => set({ job: v })} />
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="referral-finder" />
    </div>
  )
}
