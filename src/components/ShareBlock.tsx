import { useEffect, useState } from 'react'
import type { MouseEvent, SyntheticEvent } from 'react'
import { useLang, useT } from '../i18n'
import { DOORS_DIR, PLAN_PAGE, TOOLS, WHAT_TO_SAY, toolBySlug } from '../data/tools'
import { shareLinks, sharesPage } from '../lib/share'
import { buttonClass } from './buttonClass'

/** The What to say situations: the only hashes a shared link keeps. */
const SITUATIONS = TOOLS.filter((x) => x.partOf === WHAT_TO_SAY).map((x) => x.slug)

/**
 * "Send this to a friend" (decided 2026-11-28). Sits between the page's main
 * content and the footer, after the result. Plain links only: no counter, no
 * third-party script, and the link carries the page address and nothing else
 * (`src/lib/share.ts`). English pages only while Hindi is hidden.
 *
 * The links are rebuilt from the address at the moment of the tap, because
 * What to say changes its situation with `pushState`, which no event reports.
 */
export function ShareBlock({ current }: { current: string }) {
  const t = useT()
  const { lang } = useLang()
  // The phone's own share sheet, where there is one. Known only in the browser,
  // so the server and the first render agree (no hydration mismatch).
  const [canShare, setCanShare] = useState(false)
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function')
  }, [])

  if (lang !== 'en' || !sharesPage(current)) return null

  const titleFor = (hash: string): string => {
    if (current === 'home') return 'Switch Karle'
    if (current === PLAN_PAGE) return t('planPage.seoTitle')
    if (current.startsWith(`${DOORS_DIR}/`)) {
      const id = current.slice(DOORS_DIR.length + 1)
      return t('door.seoTitle', { name: t(`door.${id}.name`) })
    }
    const situation = current === WHAT_TO_SAY && SITUATIONS.includes(hash) ? toolBySlug(hash) : undefined
    return t((situation ?? toolBySlug(current))!.titleKey)
  }

  const build = (where?: { pathname: string; hash: string }) => {
    const pathname = where?.pathname ?? (current === 'home' ? '/' : `/${current}/`)
    const hash = (where?.hash ?? '').replace(/^#/, '')
    return shareLinks({
      pathname,
      hash,
      allowedHashes: current === WHAT_TO_SAY ? SITUATIONS : [],
      title: titleFor(hash),
      template: t('share.message'),
    })
  }
  // The path always comes from the page itself, so a link is never `/gratuity/index.html` or a
  // mistyped case; only the hash (a What to say situation) is read from the address.
  const now = () => build({ pathname: current === 'home' ? '/' : `/${current}/`, hash: window.location.hash })
  // The server renders links for the page's plain address; each tap refreshes them.
  const initial = build()
  const refresh = (kind: 'whatsapp' | 'linkedin') => (e: SyntheticEvent<HTMLAnchorElement>) => {
    e.currentTarget.href = now()[kind]
  }

  const copy = async () => {
    const { url } = now()
    let ok = false
    try {
      await navigator.clipboard.writeText(url)
      ok = true
    } catch {
      // Clipboard refused (some in-app browsers): copy through a hidden text box
      // that is removed straight away, so no field is left in the page.
      const box = document.createElement('textarea')
      box.value = url
      box.setAttribute('readonly', '')
      box.className = 'fixed -left-[9999px] top-0'
      document.body.appendChild(box)
      box.select()
      box.setSelectionRange(0, url.length)
      try {
        ok = document.execCommand('copy')
      } catch {
        ok = false
      } finally {
        box.remove()
      }
    }
    // Never say "Copied" when nothing was.
    if (!ok) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  const more = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    const { url, text } = now()
    // Called straight from the tap, nothing awaited first: phones require it.
    navigator.share({ title: document.title, text, url }).catch(() => {
      /* closed the sheet, or the browser refused: nothing to do */
    })
  }

  const link = `${buttonClass('secondary', 'sm')} no-underline`
  return (
    <aside aria-label={t('share.label')} data-share className="no-print mx-auto max-w-6xl px-4 pb-10 sm:px-6">
      <div className="rounded-2xl border border-line bg-card p-4 sm:p-5">
        <p className="text-[15px] font-semibold text-ink">{t('share.heading')}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a
            href={initial.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            data-share-whatsapp
            className={link}
            onPointerDown={refresh('whatsapp')}
            onFocus={refresh('whatsapp')}
            onClick={refresh('whatsapp')}
          >
            {t('share.whatsapp')}
          </a>
          {/* A LinkedIn share opens a public post, and many readers are quietly
              planning to leave. Where the phone's share sheet exists it offers
              LinkedIn's app and its private messages, so the button is for the rest. */}
          {!canShare && (
            <a
              href={initial.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              data-share-linkedin
              className={link}
              onPointerDown={refresh('linkedin')}
              onFocus={refresh('linkedin')}
              onClick={refresh('linkedin')}
            >
              {t('share.linkedin')}
            </a>
          )}
          <button type="button" data-share-copy onClick={copy} className={buttonClass('secondary', 'sm')}>
            {copied ? t('share.copied') : t('share.copy')}
          </button>
          {canShare && (
            <button type="button" data-share-more onClick={more} className={buttonClass('secondary', 'sm')}>
              {t('share.more')}
            </button>
          )}
        </div>
        <p role="status" className="sr-only">
          {copied ? t('share.copied') : ''}
        </p>
      </div>
    </aside>
  )
}
