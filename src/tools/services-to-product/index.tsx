import { IslandRoot } from '../../components/IslandRoot'
import { NextStep } from '../../components/NextStep'
import { Card, Disclaimer, VerdictBanner } from '../../components/ui'
import { toolHref } from '../../lib/toolHref'
import { toolBySlug } from '../../data/tools'
import { useLang, useT, type Lang } from '../../i18n'

/**
 * From IT services to a product company (2026-12-16): one text page for a
 * common move, in the where-to-find-openings pattern. Guidance only: no
 * statute, no salary figure, no named company. Each section ends on the tool
 * that does that part of the work.
 */
const SECTIONS = [
  { id: 'different', links: [] },
  { id: 'describe', links: ['fix-my-profile'] },
  { id: 'interviews', links: ['interview-prep'] },
  { id: 'wayin', links: ['referral-finder', 'where-to-find-openings'] },
  { id: 'notice', links: ['notice-period-reply'] },
  { id: 'pay', links: ['real-hike', 'esop-reality'] },
] as const

/** How many bullet points each section has, `services-to-product.<id>.<n>` from 1. */
export const POINTS: Readonly<Record<(typeof SECTIONS)[number]['id'], number>> = {
  different: 3,
  describe: 3,
  interviews: 3,
  wayin: 2,
  notice: 2,
  pay: 2,
}

const LINK = 'inline-flex min-h-[44px] items-center font-semibold text-saffron-strong underline underline-offset-4'
const H2 = 'font-display text-[18px] font-bold leading-snug text-ink'
const BODY = 'text-[15px] leading-relaxed text-ink-soft'

export default function ServicesToProductTool({ lang = 'en' }: { lang?: Lang }) {
  return (
    <IslandRoot lang={lang} current="services-to-product">
      <Body />
    </IslandRoot>
  )
}

function Body() {
  const t = useT()
  const { lang } = useLang()
  const k = (key: string) => t(`services-to-product.${key}`)
  return (
    <div data-tool="services-to-product" className="mx-auto max-w-3xl">
      <div className="space-y-4">
        <VerdictBanner>{k('verdict')}</VerdictBanner>
        {SECTIONS.map((section) => (
          <Card key={section.id} className="space-y-3">
            <h2 data-section={section.id} className={H2}>
              {k(`${section.id}.title`)}
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              {Array.from({ length: POINTS[section.id] }, (_, i) => (
                <li key={i} className={BODY}>
                  {k(`${section.id}.${i + 1}`)}
                </li>
              ))}
            </ul>
            {section.links.length > 0 && (
              <div className="flex flex-col">
                {section.links.map((slug) => (
                  <a key={slug} href={toolHref(lang, slug)} data-link={slug} className={LINK}>
                    {t(toolBySlug(slug)!.titleKey)}
                  </a>
                ))}
              </div>
            )}
          </Card>
        ))}
        <Disclaimer>{k('note')}</Disclaimer>
        <NextStep from="services-to-product" />
      </div>
    </div>
  )
}
