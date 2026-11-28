/**
 * "Send this to a friend" links (decided 2026-11-28). They carry only this
 * site's page address and a fixed message: no query string, no tracking tags,
 * nothing the visitor typed or stored. The only hash kept is a What to say
 * situation (`#buyout-ask`), which names a situation, never anything typed.
 */
import { BASE, SITE } from '../../site.config.mjs'
import { DOORS_DIR, PLAN_PAGE, toolBySlug } from '../data/tools'

export interface ShareLinks {
  /** The page's public address, as sent. */
  url: string
  /** The message without the address (the phone share sheet adds the address itself). */
  text: string
  whatsapp: string
  linkedin: string
}

/**
 * `pathname` and `hash` come from the current address. The address is always
 * rebuilt on SITE + BASE so a link made on a preview or local copy still points
 * at the live site. `allowedHashes` lists the hashes worth keeping on this page.
 */
export function shareLinks(opts: {
  pathname: string
  hash?: string
  allowedHashes?: readonly string[]
  title: string
  template: string
}): ShareLinks {
  const base = BASE.endsWith('/') ? BASE : `${BASE}/`
  let path = opts.pathname.startsWith(base) ? opts.pathname.slice(base.length) : opts.pathname.replace(/^\/+/, '')
  // Only the path's own characters; a stray query or hash in it is dropped.
  path = path.split(/[?#]/)[0]!
  const hash = (opts.hash ?? '').replace(/^#/, '')
  const keep = hash !== '' && (opts.allowedHashes ?? []).includes(hash)
  const url = `${SITE.replace(/\/$/, '')}${base}${path}${keep ? `#${hash}` : ''}`
  const text = opts.template.replace('{title}', opts.title)
  return {
    url,
    text,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  }
}

/** The pages that offer "send this to a friend": home, step pages, the plan, and every tool page. */
export function sharesPage(current: string): boolean {
  if (current === 'home' || current === PLAN_PAGE || current.startsWith(`${DOORS_DIR}/`)) return true
  const tool = toolBySlug(current)
  return Boolean(tool && !tool.partOf)
}
