import { describe, expect, it } from 'vitest'
import { scanOfferScam } from './offerScam'

const cleanInput = {
  company: 'Acme Technologies',
  emailDomain: 'acme.com',
  offerText:
    'We are pleased to offer you the role of Software Engineer. Your joining date is 1 September. Please sign and return this letter.',
}

describe('scanOfferScam', () => {
  it('clean corporate offer returns only the two info hints', () => {
    const flags = scanOfferScam(cleanInput)
    expect(flags.map((f) => f.id)).toEqual(['epfo-hint', 'mca-hint'])
    expect(flags.every((f) => f.severity === 'info')).toBe(true)
  })

  it('gmail plus deposit text returns deposit as the only red, free-mail as amber', () => {
    const flags = scanOfferScam({
      company: 'Acme Technologies',
      emailDomain: 'gmail.com',
      offerText: 'Please pay a security deposit of Rs 5000 before joining to receive your laptop.',
    })
    expect(flags.map((f) => f.id)).toEqual(['deposit-ask', 'free-mail', 'epfo-hint', 'mca-hint'])
    expect(flags[0]!.severity).toBe('red')
    expect(flags[1]!.severity).toBe('amber')
  })
})
