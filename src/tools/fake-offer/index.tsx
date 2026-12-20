import { useEffect, useMemo, useState } from 'react'
import { scanOfferScam } from '../../engine/offerScam'
import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { buttonClass } from '../../components/buttonClass'
import { Card, ResultHeading, Disclaimer, TextArea, TextField, VerdictBanner } from '../../components/ui'
import { readJson, writeJson } from '../../lib/storage'
import { useT, type Lang } from '../../i18n'

const STORAGE_KEY = 'switchkarle.fake-offer.v1' as const

interface Draft {
  company: string
  emailDomain: string
  offerText: string
}

const EMPTY: Draft = { company: '', emailDomain: '', offerText: '' }

export default function FakeOfferTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="fake-offer">
      <Body />
    </IslandRoot>
  )
}

function HintText({ text }: { text: string }) {
  const match = text.match(/(https?:\/\/[^\s]+)/)
  if (!match) return <>{text}</>
  const url = match[1]!
  const at = text.indexOf(url)
  return (
    <>
      {text.slice(0, at)}
      <a href={url} className="underline" target="_blank" rel="noreferrer">
        {url}
      </a>
      {text.slice(at + url.length)}
    </>
  )
}

function Body() {
  const t = useT()
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    setDraft(readJson<Draft>(STORAGE_KEY, EMPTY))
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    writeJson(STORAGE_KEY, draft)
  }, [draft, hydrated])

  const flags = useMemo(() => scanOfferScam(draft), [draft])
  const reds = flags.filter((f) => f.severity === 'red')
  const ambers = flags.filter((f) => f.severity === 'amber')

  /** No pasted text = nothing scanned. Sender fields alone never unlock a verdict. */
  const isBlank = draft.offerText.trim() === ''

  const verdict =
    reds.length > 0
      ? reds.length === 1
        ? t('fake-offer.verdict.redOne')
        : t('fake-offer.verdict.red', { n: reds.length })
      : ambers.length > 0
        ? t('fake-offer.verdict.amber')
        : t('fake-offer.verdict.clean')

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))

  const onEmail = (raw: string) => {
    const trimmed = raw.trim()
    const at = trimmed.lastIndexOf('@')
    set({ emailDomain: at >= 0 ? trimmed.slice(at + 1) : trimmed })
  }

  return (
    <div data-tool="fake-offer" className="grid gap-4 lg:grid-cols-[minmax(320px,2fr)_3fr] lg:grid-rows-[auto_1fr] lg:items-start">
      <div className="space-y-4 lg:order-last">
        <ResultHeading />
        {isBlank ? (
          <p className="rounded-xl border border-line bg-paper px-3 py-2.5 text-[13px] font-semibold leading-snug text-ink-soft">
            {t('fake-offer.verdict.blank')}
          </p>
        ) : (
          <VerdictBanner tone={reds.length ? 'alarm' : ambers.length ? 'amber' : 'leaf'}>{verdict}</VerdictBanner>
        )}
        {/* A hard stop: someone may already have paid, so where to report comes first. */}
        {!isBlank && reds.length > 0 && <IfAlreadyPaid />}
        {!isBlank &&
          flags.map((f) => (
            <Card key={f.id} className="space-y-1.5">
              <p className="flex flex-wrap items-center gap-2 text-[13px] font-bold">
                <span
                  className={`rounded-full px-2 py-0.5 text-[12px] font-bold uppercase tracking-wide ${
                    f.severity === 'red'
                      ? 'bg-alarm text-white'
                      : f.severity === 'amber'
                        ? 'bg-amberflag text-white'
                        : 'bg-line text-ink-soft'
                  }`}
                >
                  {t(`flagChip.${f.severity}`)}
                </span>
                {t(`fake-offer.flag.${f.id}.title`, f.params)}
              </p>
              <p className="text-[14px] leading-relaxed text-ink-soft">
                {t(`fake-offer.flag.${f.id}.detail`, f.params)}
              </p>
              <p className="rounded-lg bg-paper p-2.5 text-[13px] leading-relaxed">
                <span className="font-bold text-saffron-strong">{t('fake-offer.verify')} </span>
                <HintText text={t(`fake-offer.flag.${f.id}.hint`, f.params)} />
              </p>
            </Card>
          ))}
        {!isBlank && reds.length === 0 && <IfAlreadyPaid />}
        <Disclaimer>{t('fake-offer.disclaimer')}</Disclaimer>
        {/* Nothing checked yet, or hard stops on the letter: moving on to resigning
            would be the wrong advice (N3). */}
      </div>

      <Card className="space-y-3 lg:row-span-2 lg:sticky lg:top-20">
        <h2 className="text-[18px] font-semibold leading-snug">{t('fake-offer.formTitle')}</h2>
        <TextField
          label={t('fake-offer.company')}
          value={draft.company}
          onChange={(v) => set({ company: v })}
          placeholder="Acme Technologies"
        />
        <TextField
          label={t('fake-offer.email')}
          hint={t('fake-offer.emailHint')}
          value={draft.emailDomain}
          onChange={onEmail}
          placeholder="hr@acme.com"
        />
        <TextArea
          label={t('fake-offer.text')}
          hint={t('fake-offer.textHint')}
          value={draft.offerText}
          onChange={(v) => set({ offerText: v })}
          rows={8}
        />
      </Card>
      <NextStep className="lg:order-last lg:col-start-2" from="fake-offer" hidden={isBlank || reds.length > 0} />
    </div>
  )
}

/**
 * Where to report once money or documents have gone. Both channels from the
 * Ministry of Home Affairs (I4C), checked 2026-12-19:
 * https://i4c.mha.gov.in/ncrp.aspx — complaints "through helpline number 1930
 * or on National Cybercrime Reporting Portal" (cybercrime.gov.in);
 * https://www.pib.gov.in/PressReleasePage.aspx?PRID=1814120 — 1930 is "for
 * immediate reporting of financial frauds".
 */
function IfAlreadyPaid() {
  const t = useT()
  return (
    <Card className="space-y-2">
      <h3 data-if-paid className="text-[15px] font-semibold leading-snug">{t('fake-offer.report.title')}</h3>
      <p className="text-[14px] leading-relaxed">{t('fake-offer.report.paid')}</p>
      <a
        href="tel:1930"
        className={buttonClass('primary', 'sm')}
      >
        {t('fake-offer.report.call')}
      </a>
      <p className="text-[14px] leading-relaxed">
        <HintText text={t('fake-offer.report.docs')} />
      </p>
      <p className="text-[13px] leading-relaxed text-ink-soft">{t('fake-offer.report.keep')}</p>
    </Card>
  )
}
