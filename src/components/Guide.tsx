import { useLang, useT } from '../i18n'
import { guideFor, guideKey } from '../data/guides'
import { DOORS_DIR } from '../data/tools'
import { withLang } from '../lib/langPath'
import { toolHref } from '../lib/toolHref'

const LINK = 'inline-flex min-h-[44px] items-center font-semibold text-saffron-strong underline underline-offset-4'

/**
 * "Common questions" under a tool or step page (`src/data/guides.ts`). Plain
 * text in the server-rendered page, so it reads the same with or without
 * JavaScript. Shows nothing on a page without a guide.
 */
export function Guide({ current }: { current: string }) {
  const t = useT()
  const { lang } = useLang()
  const guide = guideFor(current)
  if (!guide) return null
  const href = (to: string) => (to.startsWith(`${DOORS_DIR}/`) ? withLang(lang, to) : toolHref(lang, to))
  return (
    <section data-guide={guide.id} aria-labelledby="guide-title" className="mt-12 max-w-2xl border-t border-line pt-8">
      <h2 id="guide-title" className="font-display text-[22px] font-bold leading-snug tracking-[-0.01em] text-ink">
        {t(`guide.${guide.id}.title`)}
      </h2>
      <div className="mt-4 space-y-6">
        {guide.items.map((item, i) => {
          const n = i + 1
          return (
            <div key={n} data-guide-item={n}>
              <h3 className="text-[17px] font-bold leading-snug text-ink">{t(guideKey(guide, 'q', n))}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft">{t(guideKey(guide, 'a', n))}</p>
              {item.source && (
                <p data-guide-source className="mt-1 text-[13px] leading-relaxed text-ink-soft">
                  {t('guide.source')}{' '}
                  <a href={item.source.href} rel="noopener noreferrer" lang="en" className="underline underline-offset-2">
                    {item.source.label}
                  </a>
                </p>
              )}
              {item.link && (
                <a href={href(item.link)} data-guide-link={item.link} className={LINK}>
                  {t(guideKey(guide, 'link', n))}
                </a>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
