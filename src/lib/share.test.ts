import { describe, expect, it } from 'vitest'
import { shareLinks } from './share'

const template = 'This might be useful: {title}'

describe('shareLinks', () => {
  it('sends the live address of the page and the message', () => {
    const l = shareLinks({ pathname: '/gratuity/', title: 'Gratuity calculator', template })
    expect(l.url).toBe('https://switchkarle.fyi/gratuity/')
    expect(l.text).toBe('This might be useful: Gratuity calculator')
    expect(l.whatsapp).toBe(
      `https://wa.me/?text=${encodeURIComponent('This might be useful: Gratuity calculator https://switchkarle.fyi/gratuity/')}`,
    )
    expect(l.linkedin).toBe(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent('https://switchkarle.fyi/gratuity/')}`)
  })

  it('never carries a query string or an unknown hash', () => {
    const l = shareLinks({ pathname: '/decoder/?ctc=1800000#ctc=1800000', hash: '#ctc=1800000', title: 'X', template })
    expect(l.url).toBe('https://switchkarle.fyi/decoder/')
    for (const s of [l.url, l.whatsapp, l.linkedin]) expect(s).not.toMatch(/1800000/)
  })

  it('keeps a What to say situation', () => {
    const l = shareLinks({ pathname: '/what-to-say/', hash: '#buyout-ask', allowedHashes: ['buyout-ask'], title: 'X', template })
    expect(l.url).toBe('https://switchkarle.fyi/what-to-say/#buyout-ask')
    expect(l.whatsapp).toContain('%23buyout-ask')
  })

  it('maps the home page to the site root', () => {
    expect(shareLinks({ pathname: '/', title: 'Switch Karle', template }).url).toBe('https://switchkarle.fyi/')
  })
})
