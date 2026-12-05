import { describe, expect, it } from 'vitest'
import { profilePrompt } from './profileFix'

const base = { resume: 'Technology Analyst (2020 - 2025)\n- Built 12 dashboards.', role: '', jobPost: '' }

describe('profilePrompt', () => {
  it('asks for every part under its numbered heading, paste-ready parts in code blocks', () => {
    const p = profilePrompt(base)
    for (const h of ['1. Roles I fit best', '2. Naukri resume headline', '4. Naukri profile summary', '6. LinkedIn About', '10. Questions to fill the gaps'])
      expect(p).toContain(`## ${h}`)
    expect(p).toContain('inside one plain code block')
    expect(p).toContain('<resume>\nTechnology Analyst')
  })

  it('on the Hindi page, explains in Hinglish but keeps paste-ready text in English', () => {
    expect(profilePrompt(base)).not.toContain('Hinglish')
    const hi = profilePrompt({ ...base, lang: 'hi' })
    expect(hi).toContain('simple Hinglish')
    expect(hi).toContain('Keep the numbered headings exactly as written above, in English')
    expect(hi).toContain('everything inside the code blocks in English')
  })
})
