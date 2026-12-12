import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { Card, Disclaimer, VerdictBanner } from '../../components/ui'
import { toolHref } from '../../lib/toolHref'
import { useLang, useT, type Lang } from '../../i18n'

/**
 * Where to find openings (Kalpit, 2026-12-11): Switch Karle stays the guide
 * and lists no jobs, so this page says which job site suits whom and points
 * out. Plain links only: no affiliate codes, no tracking parameters, and
 * nothing here talks to any job site. Each board's line restates what the
 * board says about itself on its own pages (read 2026-12-11).
 */
const BOARDS = [
  { id: 'naukri', url: 'https://www.naukri.com/' },
  { id: 'linkedin', url: 'https://www.linkedin.com/jobs/' },
  { id: 'iimjobs', url: 'https://www.iimjobs.com/' },
  { id: 'instahyre', url: 'https://www.instahyre.com/' },
  { id: 'cutshort', url: 'https://cutshort.io/' },
  { id: 'unstop', url: 'https://unstop.com/' },
  { id: 'apna', url: 'https://apna.co/' },
] as const

const ALERT_STEPS = ['naukri', 'linkedin', 'others'] as const

const LINK = 'font-semibold text-ink underline'
const H2 = 'font-display text-[18px] font-bold leading-snug text-ink'
const BODY = 'text-[14px] leading-relaxed text-ink-soft'

export default function WhereToFindOpeningsTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="where-to-find-openings">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const { lang } = useLang()
  const k = (key: string) => t(`where-to-find-openings.${key}`)
  return (
    <div data-tool="where-to-find-openings" className="mx-auto max-w-3xl">
      <div className="space-y-4">
        <VerdictBanner>{k('verdict')}</VerdictBanner>

        <Card className="space-y-3">
          <h2 className={H2}>{k('boards.title')}</h2>
          <ul className="divide-y divide-line">
            {BOARDS.map((board) => (
              <li key={board.id} data-board={board.id} className="py-3 first:pt-0 last:pb-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-faint">{k(`board.${board.id}.for`)}</p>
                <p className="mt-0.5 text-[15px] font-semibold">
                  <a href={board.url} target="_blank" rel="noopener noreferrer" className={LINK}>
                    {k(`board.${board.id}.name`)}
                  </a>
                </p>
                <p className={`mt-1 ${BODY}`}>{k(`board.${board.id}.body`)}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <h2 className={H2}>{k('alerts.title')}</h2>
          <p className={BODY}>{k('alerts.lead')}</p>
          <ul className="list-disc space-y-2 pl-5">
            {ALERT_STEPS.map((id) => (
              <li key={id} className={BODY}>
                {k(`alerts.${id}`)}
              </li>
            ))}
          </ul>
          <p className={BODY}>{k('alerts.tip')}</p>
        </Card>

        <Card className="space-y-3">
          <h2 className={H2}>{k('profile.title')}</h2>
          <p className={BODY}>{k('profile.lead')}</p>
          <p className={BODY}>{k('profile.how')}</p>
          <p className={BODY}>
            <a href={toolHref(lang, 'fix-my-profile')} className={LINK} data-fixer-link>
              {t('fix-my-profile.title')}
            </a>
          </p>
        </Card>

        <Disclaimer>{k('note')}</Disclaimer>
        <NextStep from="where-to-find-openings" />
      </div>
    </div>
  )
}
