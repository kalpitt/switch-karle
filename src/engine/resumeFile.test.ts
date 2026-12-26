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
})
