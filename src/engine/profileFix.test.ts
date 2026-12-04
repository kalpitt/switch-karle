import { describe, expect, it } from 'vitest'
import { cleanJobPost, cleanResume, nameHints, resumeProblem } from './profileFix'

const RESUME = `Rahul Kumar Sharma
Email: rahul.sharma@example.com | +91 98765 43210 | linkedin.com/in/rahulks
Address: 12 MG Road, Pune 411001
DOB: 12/03/1996

Technology Analyst, Large IT Services Co. (2019 - 2024)
- Responsible for end-to-end delivery of weekly reports for a banking client.
- Built 12 Power BI dashboards used by the risk team.
- Wrote SQL queries to merge 3 data sources.

Skills: SQL, Power BI, Microsoft Excel, Python`

describe('cleanResume', () => {
  const { text, removed } = cleanResume(RESUME)

  it('removes the name line, contact details, address and date of birth', () => {
    expect(text).not.toContain('Rahul Kumar Sharma')
    expect(text).not.toContain('rahul.sharma@example.com')
    expect(text).not.toContain('98765')
    expect(text).not.toContain('linkedin.com')
    expect(text).not.toContain('MG Road')
    expect(text).not.toContain('12/03/1996')
  })

  it('keeps the work, the numbers in it and the skills', () => {
    expect(text).toContain('Technology Analyst, Large IT Services Co. (2019 - 2024)')
    expect(text).toContain('Built 12 Power BI dashboards used by the risk team.')
    expect(text).toContain('Skills: SQL, Power BI, Microsoft Excel, Python')
  })

  it('says what it removed, by kind and count', () => {
    expect(removed).toEqual([
      { kind: 'name', count: 1 },
      { kind: 'phone', count: 1 },
      { kind: 'email', count: 1 },
      { kind: 'link', count: 1 },
      { kind: 'address', count: 1 },
      { kind: 'dob', count: 1 },
    ])
  })

  it('does not take a heading for a name', () => {
    expect(cleanResume('Professional Summary\nSix years in operations.').removed).toEqual([])
    expect(cleanResume('CURRICULUM VITAE\nSix years in operations.').removed).toEqual([])
  })

  it('catches the usual Indian phone shapes, PAN and Aadhaar', () => {
    const r = cleanResume('Work notes\nCall 098765-43210 or (+91) 9876543210 or 9876543210. PAN ABCDE1234F. Aadhaar 2345 6789 0123.')
    expect(r.text).not.toMatch(/\d{5}/)
    expect(r.removed).toEqual([
      { kind: 'phone', count: 3 },
      { kind: 'pan', count: 1 },
      { kind: 'aadhaar', count: 1 },
    ])
  })

  it('leaves years and small counts alone', () => {
    expect(cleanResume('Notes on work\nLed 40 people from 2012 to 2024, cut cost 9%.').text).toBe(
      'Notes on work\nLed 40 people from 2012 to 2024, cut cost 9%.',
    )
  })

  it('is idempotent, so the Worker can run it again', () => {
    expect(cleanResume(text).text).toBe(text)
  })
})

describe('resumeProblem', () => {
  it('flags empty, too short and too long', () => {
    expect(resumeProblem('  ')).toBe('empty')
    expect(resumeProblem('a'.repeat(199))).toBe('tooShort')
    expect(resumeProblem('a'.repeat(12_001))).toBe('tooLong')
    expect(resumeProblem('a'.repeat(500))).toBeNull()
  })
})

describe('cleanResume: the name again, and personal details', () => {
  const RESUME = `Ravi Kumar Sharma
Technology Analyst, an IT services company (2020 - 2025)
- Built 12 Power BI dashboards used by the risk team.

Personal Details
Father's Name: Suresh Sharma
Marital Status: Married
Gender: Male
Nationality: Indian
Name: Ravi Kumar Sharma

DECLARATION
I, Ravi Kumar Sharma, hereby declare that the above information is true.
Place: Pune
(RAVI KUMAR SHARMA)`

  it('removes every later copy of the name and the personal-details lines', () => {
    const { text, removed } = cleanResume(RESUME)
    expect(text).not.toMatch(/ravi|suresh|married|male|indian|pune|hereby/i)
    expect(text).toContain('Built 12 Power BI dashboards used by the risk team.')
    expect(removed.map((r) => r.kind)).toEqual(['name', 'personal'])
  })
})

describe('cleanJobPost', () => {
  it('keeps the title and takes out a recruiter email', () => {
    const text = cleanJobPost('Talent Acquisition Specialist\nWe need 3+ years hiring. Mail hr@example.com')
    expect(text).toContain('Talent Acquisition Specialist')
    expect(text).not.toContain('hr@example.com')
  })
})

describe('cleanResume: what PDF text looks like', () => {
  it('takes out a phone with double spaces and an unlabelled address at the top', () => {
    const { text, removed } = cleanResume(`Meera Iyer
+91 98260  14573 | meera@example.com
Plot 14, Phase II, Peenya Industrial Area, Bengaluru - 560058

Plant Operations Lead, an auto parts maker (2019 - 2025)
- Cut scrap from 6% to 4% on two lines.
- Ran a road safety drive, with posters, for 300 workers.`)
    expect(text).not.toMatch(/14573|Peenya|560058/)
    expect(text).toContain('Cut scrap from 6% to 4% on two lines.')
    expect(text).toContain('Ran a road safety drive, with posters, for 300 workers.')
    expect(removed.find((r) => r.kind === 'address')).toBeTruthy()
  })
})


describe('cleanResume: names that are not on the first line alone', () => {
  const WORK = `Technology Analyst, an IT services company (2020 - 2025)
- Built 12 Power BI dashboards used by the risk team.`

  it('does not take a job title at the top for a name', () => {
    expect(cleanResume(`Senior Software Engineer\n${WORK}`).removed).toEqual([])
    expect(cleanResume(`Business Development Executive\n${WORK}`).removed).toEqual([])
  })

  it('finds the name after a heading, using the email address', () => {
    const { text, removed } = cleanResume(`RESUME\nPriya Nair\npriyanair88@example.com\n${WORK}\n\n(Priya Nair)`)
    expect(text).not.toMatch(/priya|nair/i)
    expect(removed[0]).toEqual({ kind: 'name', count: 1 })
  })

  it('finds a name that shares its line with a title', () => {
    const { text } = cleanResume(`Arjun Mehta | Data Analyst\narjun.m@example.com\n${WORK}`)
    expect(text).not.toMatch(/arjun|mehta/i)
    expect(text).toContain('Data Analyst')
  })

  it('uses hints from the file name or the biggest PDF text', () => {
    const top = `Mobile: 98765 43210\nSuresh Babu K\n${WORK}`
    expect(cleanResume(top).text).toContain('Suresh Babu K')
    const { text } = cleanResume(top, { hints: nameHints('Suresh_Babu_Resume_2024.pdf') })
    expect(text).not.toMatch(/suresh|babu/i)
    expect(text).toContain('Built 12 Power BI dashboards')
  })

  it('keeps a hint word that sits in the work', () => {
    const { text } = cleanResume(`Kiran Rao\n${WORK}\n- Trained 4 people at Rao Industries.`, { hints: nameHints('Kiran Rao') })
    expect(text).toContain('Trained 4 people')
  })
})

describe('nameHints', () => {
  it('keeps name words and drops resume words', () => {
    expect(nameHints('Ravi_Kumar_Updated_Resume_2024 (1).pdf')).toEqual(['ravi', 'kumar'])
    expect(nameHints('CV final.docx')).toEqual([])
  })
})
