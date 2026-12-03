import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { useMemo, useState } from 'react'
import { Card, CopyButton, Disclaimer, TextField, VerdictBanner } from '../../components/ui'
import { formatLongDate } from '../../lib/formatDate'
import { withLang } from '../../lib/langPath'
import { useLang, useT, type Lang } from '../../i18n'

export default function OfferGoesColdTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="offer-goes-cold">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const { lang } = useLang()
  const t = useT()
  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [role, setRole] = useState('')
  const [lwd, setLwd] = useState('')
  // A ready email, not a prompt (PRODUCT.md, 2026-12-03): blanks stay as
  // visible brackets and the user fills them after copying.
  const email = useMemo(
    () =>
      t('offer-goes-cold.email.body', {
        name: name.trim() || t('offer-goes-cold.email.ph.name'),
        company: company.trim() || t('offer-goes-cold.email.ph.company'),
        role: role.trim() || t('offer-goes-cold.email.ph.role'),
        lwd: lwd ? formatLongDate(lwd, lang) : t('offer-goes-cold.email.ph.lwd'),
      }),
    [t, name, company, role, lwd, lang],
  )
  const blanks = !(name.trim() && company.trim() && role.trim() && lwd)

  return (
    <div data-tool="offer-goes-cold" className="mx-auto max-w-3xl">
      <div className="space-y-4">
        <VerdictBanner>{t('offer-goes-cold.verdict')}</VerdictBanner>

        <Card className="space-y-2">
          <h2 className="text-[15px] font-semibold">{t('offer-goes-cold.now.title')}</h2>
          <ol data-do-now className="list-decimal space-y-1 pl-5 text-[14px] leading-relaxed">
            <li>{t('offer-goes-cold.now.1')}</li>
            <li>{t('offer-goes-cold.now.2')}</li>
            <li>{t('offer-goes-cold.now.3')}</li>
          </ol>
        </Card>

        <Card>
          <div data-cold-email className="space-y-3">
            <h2 className="text-[15px] font-semibold">{t('offer-goes-cold.email.title')}</h2>
            <TextField label={t('offer-goes-cold.email.name')} value={name} onChange={setName} />
            <TextField label={t('offer-goes-cold.email.company')} value={company} onChange={setCompany} />
            <TextField label={t('offer-goes-cold.email.role')} value={role} onChange={setRole} />
            <TextField label={t('offer-goes-cold.email.lwd')} type="date" value={lwd} onChange={setLwd} />
            <pre className="whitespace-pre-wrap font-sans text-[15px] leading-relaxed">{email}</pre>
            <CopyButton text={email} label={t('offer-goes-cold.email.copy')} copiedLabel={t('ui.copied')} />
            {blanks && <p className="text-[13px] text-ink-soft">{t('offer-goes-cold.email.blanks')}</p>}
          </div>
        </Card>
        
        <Card className="space-y-2">
          <h2 className="text-[15px] font-semibold">{t('offer-goes-cold.s1.title')}</h2>
          <p className="text-[14px] leading-relaxed text-ink-soft">
            {t('offer-goes-cold.s1.body.1')}
            <a href={withLang(lang, 'bgv-prep')} className="font-semibold underline">
              {t('bgv-prep.title')}
            </a>
            {t('offer-goes-cold.s1.and')}
            <a href={withLang(lang, 'relieving-chaser')} className="font-semibold underline">
              {t('relieving-chaser.title')}
            </a>
            {t('offer-goes-cold.s1.body.2')}
          </p>
        </Card>

        <Card className="space-y-2">
          <h2 className="text-[15px] font-semibold">{t('offer-goes-cold.s2.title')}</h2>
          <p className="text-[14px] leading-relaxed text-ink-soft">{t('offer-goes-cold.s2.body')}</p>
        </Card>

        <Card className="space-y-2">
          <h2 className="text-[15px] font-semibold">{t('offer-goes-cold.s3.title')}</h2>
          <p className="text-[14px] leading-relaxed text-ink-soft">{t('offer-goes-cold.s3.body')}</p>
        </Card>

        <Card className="space-y-2">
          <h2 className="text-[15px] font-semibold">{t('offer-goes-cold.s4.title')}</h2>
          <p className="text-[14px] leading-relaxed text-ink-soft">
            {t('offer-goes-cold.s4.body.1')}
            <a href={withLang(lang, 'tracker')} className="font-semibold underline">
              {t('tab.tracker')}
            </a>
            {t('offer-goes-cold.s4.body.2')}
          </p>
        </Card>

        <Card className="space-y-2">
          <h2 className="text-[15px] font-semibold">{t('offer-goes-cold.s5.title')}</h2>
          <p className="text-[14px] leading-relaxed text-ink-soft">
            {t('offer-goes-cold.s5.body.1')}
            <a href={withLang(lang, 'clause-library')} className="font-semibold underline">
              {t('clause-library.title')}
            </a>
            {t('offer-goes-cold.s5.body.2')}
          </p>
        </Card>

        <Card className="space-y-2">
          <h2 className="text-[15px] font-semibold">{t('offer-goes-cold.s6.title')}</h2>
          <p className="text-[14px] leading-relaxed text-ink-soft">
            {t('offer-goes-cold.s6.body.1')}
            <a href={withLang(lang, 'fnf-checker')} className="font-semibold underline">
              {t('fnf-checker.title')}
            </a>
            {t('offer-goes-cold.s6.body.2')}
            <a href={withLang(lang, 'insurance-gap')} className="font-semibold underline">
              {t('insurance-gap.title')}
            </a>
            {t('offer-goes-cold.s6.body.3')}
            <a href={withLang(lang, 'notice-tracker')} className="font-semibold underline">
              {t('notice-tracker.title')}
            </a>
            {t('offer-goes-cold.s6.body.4')}
          </p>
        </Card>

        <Disclaimer>{t('ui.disclaimer.guide')}</Disclaimer>
        <NextStep from="offer-goes-cold" />
      </div>
    </div>
  )
}
