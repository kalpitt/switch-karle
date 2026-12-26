import { describe, expect, it } from 'vitest'
import { shareLinks } from './share'

const template = 'This might be useful: {title}'

describe('shareLinks', () => {
  it('never carries a query string or an unknown hash', () => {
    const l = shareLinks({ pathname: '/decoder/?ctc=1800000#ctc=1800000', hash: '#ctc=1800000', title: 'X', template })
    expect(l.url).toBe('https://switchkarle.fyi/decoder/')
    for (const s of [l.url, l.whatsapp, l.linkedin]) expect(s).not.toMatch(/1800000/)
  })
})
