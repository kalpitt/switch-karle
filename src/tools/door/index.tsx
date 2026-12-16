import { useLang, useT, type Lang } from '../../i18n'
import { IslandRoot } from '../../components/IslandRoot'
import { EntryRow } from '../../components/ToolRow'
import { ChevronRight } from '../../components/icons'
import { buttonClass } from '../../components/buttonClass'
import { latinLang } from '../../lib/latinLang'
import { withLang } from '../../lib/langPath'
import { toolHref } from '../../lib/toolHref'
import { LAID_OFF, doorById, doorPath, type Door, type DoorId } from '../../data/doors'
import { PLAN_PAGE, TOOLS_PAGE, toolBySlug } from '../../data/tools'
import { LaidOffMore, Runway } from './LaidOffMore'

/**
 * A step page, /start/<id>/ (the front-door rebuild, 2026-11-16): one tool to
 * start with, as the only dark button on the page, then at most four more, then
 * the way to every tool for this step. Short enough that the lead card and the
 * heading of the list under it fit on the first phone screen (plan rule R5).
 */
export default function DoorPage({ lang = 'en', door }: { lang?: Lang; door: DoorId }) {
  return (
    <IslandRoot lang={lang} current={doorPath(door)}>
      <DoorBody door={doorById(door)} />
    </IslandRoot>
  )
}

const DETOUR = 'inline-flex min-h-[44px] items-center py-1 font-semibold text-saffron-strong underline underline-offset-2'

function DoorBody({ door }: { door: Door }) {
  const t = useT()
  const { lang } = useLang()
  const leadTool = door.lead === PLAN_PAGE ? undefined : toolBySlug(door.lead)
  const leadTitle = leadTool ? t(leadTool.titleKey) : t('door.planTitle')
  const leadHref = leadTool ? toolHref(lang, leadTool.slug) : withLang(lang, PLAN_PAGE)

  return (
    <div data-door={door.id} className="max-w-2xl">
      <a
        href={withLang(lang)}
        className="-ml-1 inline-flex min-h-[44px] items-center gap-1 px-1 text-[15px] font-medium text-ink-soft hover:text-ink"
      >
        <ChevronRight size={16} className="rotate-180" />
        {t('door.back')}
      </a>
      <h1 className="mt-1 font-display text-[28px] font-bold leading-[1.15] tracking-[-0.02em] text-ink sm:text-[36px]">
        {t(`door.${door.id}.name`)}
      </h1>

      {/* Some people here were let go (cold read, 2026-11-19): their way in
          comes before the card, which is for someone serving notice. */}
      {door.id === 'notice' && (
        <ul data-door-detour className="mt-3 space-y-1 text-[15px] leading-snug">
          <li>
            <a href={withLang(lang, doorPath(LAID_OFF))} className={DETOUR}>
              {t('home.laid')} {t('home.laid.cta')}
            </a>
          </li>
        </ul>
      )}

      <div className="mt-5 rounded-2xl border border-line-strong bg-card p-5 sm:p-6">
        <h2 lang={latinLang(leadTitle, lang)} className="text-[19px] font-bold leading-snug text-ink">
          {leadTitle}
        </h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft">{t(`door.${door.id}.leadWhy`)}</p>
        <a href={leadHref} data-door-lead={door.lead} className={`${buttonClass('primary')} mt-4 w-full`}>
          {t('door.start')}
        </a>
      </div>

      <h2 className="mt-8 font-display text-[20px] font-bold leading-snug tracking-[-0.01em] text-ink">{t('door.also')}</h2>
      <ul className="mt-2 border-t border-line">
        {door.also.map((slug) => {
          const tool = toolBySlug(slug)
          if (!tool) return null
          const whenKey = `door.${door.id}.when.${slug}`
          const when = t(whenKey)
          return <EntryRow key={slug} entry={{ kind: 'tool', tool }} prefix={when === whenKey ? undefined : when} />
        })}
      </ul>

      {door.id !== LAID_OFF && (
        <a
          href={`${withLang(lang, TOOLS_PAGE)}#${door.id}`}
          className="mt-5 inline-flex min-h-[44px] items-center font-semibold text-saffron-strong underline underline-offset-4"
        >
          {t('door.all')}
        </a>
      )}

      {/* Under the tools, so the lead card and the list still open the page (2026-12-11). */}
      {door.id === LAID_OFF && <LaidOffMore />}
      {door.id === 'applying' && <WeeklyRoutine />}
      {/* Resigning before an offer (2026-12-17): the savings check, with its own words. */}
      {door.id === 'leaving' && (
        <div data-door-no-offer className="mt-10">
          <Runway variant="leaving" />
        </div>
      )}
    </div>
  )
}

/**
 * The weekly routine, under the applying step's tools (2026-12-16): a search
 * is a weekly habit, so the step says where the five weekly actions live. A
 * plain link; nothing is read or saved here.
 */
function WeeklyRoutine() {
  const t = useT()
  const { lang } = useLang()
  return (
    <section data-door-week aria-labelledby="door-week-title" className="mt-10 rounded-2xl border border-line bg-card p-5 sm:p-6">
      <h2 id="door-week-title" className="font-display text-[20px] font-bold leading-snug tracking-[-0.01em] text-ink">
        {t('door.applying.week.title')}
      </h2>
      <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft">{t('door.applying.week.body')}</p>
      <a
        href={toolHref(lang, 'this-week')}
        data-door-week-link
        className="mt-2 inline-flex min-h-[44px] items-center font-semibold text-saffron-strong underline underline-offset-4"
      >
        {t('door.applying.week.cta')}
      </a>
    </section>
  )
}
