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

  describe('deposit-ask', () => {
    it.each([
      'A refundable security deposit is required.',
      'Please remit the joining fee within 3 days.',
      'Training fee must be paid before onboarding.',
      'You must pay to receive a laptop on day one.',
      'Registration fee is mandatory for all new hires.',
    ])('flags deposit language: %s', (offerText) => {
      const ids = scanOfferScam({ ...cleanInput, offerText }).map((f) => f.id)
      expect(ids).toContain('deposit-ask')
    })
  })

  describe('lookalike-domain', () => {
    it.each([
      { company: 'Infosys', emailDomain: 'inf0sys.com' },
      { company: 'Infosys', emailDomain: 'infosys.co' },
      { company: 'Infosys', emailDomain: 'infosys-hr.com' },
      { company: 'Infosys', emailDomain: 'infosys-careers.com' },
      { company: 'TCS', emailDomain: 'careers.tcs.co' },
    ])('flags lookalike for $company @ $emailDomain', ({ company, emailDomain }) => {
      const ids = scanOfferScam({ ...cleanInput, company, emailDomain }).map((f) => f.id)
      expect(ids).toContain('lookalike-domain')
    })
  })

  describe('whatsapp-only', () => {
    it.each([
      'Please continue only on WhatsApp for faster processing.',
      'All further communication will be on Telegram only.',
      'Contact us only on WhatsApp to complete onboarding.',
    ])('flags messaging-only language: %s', (offerText) => {
      const ids = scanOfferScam({ ...cleanInput, offerText }).map((f) => f.id)
      expect(ids).toContain('whatsapp-only')
    })
  })
})
