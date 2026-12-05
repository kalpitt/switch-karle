import { describe, expect, it } from 'vitest'
import { buildResume } from './resumeFile'

const AI = `Sure! Here is your resume, written with the same rules.

# [Name]
[Phone] | [Email] | Chennai

## Summary
L2 Application Support Engineer with **3 years** in production support.

## Experience
**Application Support Engineer (L2)**, Zentra Systems Ltd, Chennai (2022 - Present)
- Reduced average ticket resolution time from 6 hours to 4 hours.
- Wrote 6 shell scripts to automate daily health checks.

SKILLS
Linux, Splunk, ServiceNow, SQL (Oracle)

---
Want me to tailor this for a DevOps job post?`

const ME = { name: 'Karthik R', phone: '98765 43210', email: 'karthik@example.com', city: '' }

describe('buildResume', () => {
  const { blocks, blanks } = buildResume(AI, ME)

  it('fills in the details the AI never saw', () => {
    expect(blocks[0]).toEqual({ kind: 'name', text: 'Karthik R' })
    expect(blocks[1]).toEqual({ kind: 'contact', text: '98765 43210 | karthik@example.com | Chennai' })
    expect(blanks).toEqual([])
  })

  it('drops the chat around the resume and the markdown inside it', () => {
    const all = blocks.map((b) => b.text).join('\n')
    expect(all).not.toMatch(/Sure|Want me to|\*\*|---/)
    expect(blocks).toContainEqual({ kind: 'text', text: 'L2 Application Support Engineer with 3 years in production support.' })
  })

  it('knows headings, bullets and capital-letter headings', () => {
    expect(blocks).toContainEqual({ kind: 'heading', text: 'Experience' })
    expect(blocks).toContainEqual({ kind: 'heading', text: 'SKILLS' })
    expect(blocks).toContainEqual({ kind: 'item', text: 'Wrote 6 shell scripts to automate daily health checks.' })
    expect(blocks).toContainEqual({ kind: 'role', text: 'Application Support Engineer (L2), Zentra Systems Ltd, Chennai (2022 - Present)' })
  })

  it('lists blanks the person has not filled', () => {
    const r = buildResume('# [Name]\n[Phone] | [Email] | [LinkedIn URL]\n\n## Skills\nSQL', { name: '', phone: '', email: '', city: '' })
    expect(r.blanks).toEqual(['[Name]', '[Phone]', '[Email]', '[LinkedIn URL]'])
  })

  it('drops an empty city blank instead of printing it', () => {
    const r = buildResume('# [Name]\n[Phone] | [City]\n\n## Skills\nSQL', { ...ME, city: '' })
    expect(r.blocks[1]).toEqual({ kind: 'contact', text: '98765 43210' })
  })
})
