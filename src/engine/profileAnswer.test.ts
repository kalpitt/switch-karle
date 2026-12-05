import { describe, expect, it } from 'vitest'
import { readAnswer } from './profileAnswer'

// What Copy under a ChatGPT answer gives for prompt v4: markdown headings and fences.
const CHATGPT = `## 1. Roles I fit best
1. Content Writer: strong fit. Current title, with blogs, website copy and captions.
2. Digital Content Writer: strong fit. Blogs, captions, WordPress and basic SEO match this role.
3. Website Copywriter: good fit. Website copy for 5 client brands, but no sales results shown.

## 2. Naukri resume headline
\`\`\`
Content Writer | 4 years | 12 blog posts per month | Website copy for 5 client brands | Blog Writing, Website Copy, Social Media Captions, WordPress
\`\`\`

## 3. Naukri key skills
\`\`\`
Blog Writing, Website Copy, Social Media Captions, WordPress, Basic SEO, Keyword Research, Proofreading, Product Descriptions, Canva, Grammarly, Google Docs
\`\`\`

## 4. Naukri profile summary
\`\`\`
I am a Content Writer with 4 years of experience in blogs, website copy and social media captions. I write 12 blog posts per month for a travel website. I have written website copy for 5 client brands and around 20 Instagram captions per month. I use WordPress, Canva and Grammarly, and I am comfortable writing for travel, lifestyle and fintech brands.
\`\`\`

## 5. LinkedIn headline
\`\`\`
Content Writer at Wanderlist Media | Blogs, website copy and Instagram captions | 12 blog posts per month for a travel website
\`\`\`

## 6. LinkedIn About
\`\`\`
I am a Content Writer at Wanderlist Media in Delhi. I write 12 blog posts per month for a travel website.

I have 4 years of experience in blogs, website copy and social media captions. I have written website copy for 5 client brands and around 20 Instagram captions per month. I do keyword research using free tools and optimise posts for SEO. Earlier, at Kalam Digital, I wrote 300+ product descriptions for an e-commerce site and edited and proofread articles from freelance writers. I use WordPress, Canva, Grammarly and Google Docs. I am comfortable writing for travel, lifestyle and fintech brands.
\`\`\`

## 7. Resume lines rewritten
Before: Responsible for writing 12 blog posts per month for a travel website
\`\`\`
Write 12 blog posts per month for a travel website.
\`\`\`
How many readers or page views do these posts get? Add it if you know.

Before: Handled social media captions for Instagram, around 20 per month
\`\`\`
Wrote around 20 Instagram captions per month.
\`\`\`
Did any captions get good likes, comments or shares? Add a number if you know.

Before: Wrote product descriptions for an e-commerce site, 300+ descriptions
\`\`\`
Wrote 300+ product descriptions for an e-commerce site.
\`\`\`

## 8. Worth learning or showing
- Google Search Console and Google Analytics, to show traffic from your posts
- A keyword tool like Semrush or Ahrefs
- A portfolio link with 3 to 5 of your best published pieces
- Email or newsletter writing
- A short case study of one blog that ranked or got traffic

## 9. Biggest gap
Recruiters will look for proof that your writing got traffic, rankings or engagement, and the resume shows no such result or portfolio link.

## 10. Questions to fill the gaps
- Do you have links to your published blogs or website copy?
- Which free tools did you use for keyword research?
- Did any post rank on Google or get good traffic? What were the numbers?
- Which sectors were the 5 client brands in?

Want me to redo this for another role or a job post you paste? Or should I write your whole resume with the same rules, leaving [Name], [Phone] and [Email] for you to fill in?
`

// The Hindi page: explanations in Hinglish, headings and paste text in English.
const HINGLISH = `## 1. Roles I fit best
1. DevOps Engineer: good fit. आपका target role है, पर resume में Linux, shell और Git अभी basic level पर हैं।
2. Application Support Engineer (L2): strong fit. आपका current role, 3 साल का experience और ServiceNow, Splunk।
3. Application Monitoring Engineer: good fit. Logs की monitoring Linux और Splunk पर, daily health checks के scripts।

## 2. Naukri resume headline
\`\`\`
Application Support Engineer (L2) moving to DevOps | 3 years | Ticket resolution time from 6 hours to 4 hours | 6 shell scripts | Linux log analysis, Splunk, ServiceNow
\`\`\`

## 3. Naukri key skills
\`\`\`
Linux, Log Analysis, Splunk, Shell Scripting (basic), Git (basic), SQL (Oracle), ServiceNow, Production Support, ITIL basics, Putty, WinSCP
\`\`\`

## 4. Naukri profile summary
\`\`\`
I am an L2 Application Support Engineer with 3 years of experience in production support of a retail billing application. The application is used in 400+ retail stores. I reduced average ticket resolution time from 6 hours to 4 hours and wrote 6 shell scripts to automate daily health checks. I work with Linux, Splunk, ServiceNow and SQL (Oracle). I am interested in moving to DevOps.
\`\`\`

## 5. LinkedIn headline
\`\`\`
L2 Application Support Engineer | Production support for a billing application used in 400+ retail stores | Interested in moving to DevOps
\`\`\`

## 6. LinkedIn About
\`\`\`
I am an L2 Application Support Engineer at Zentra Systems Ltd, Chennai. I reduced average ticket resolution time from 6 hours to 4 hours.

I support a billing application used in 400+ retail stores. I work on around 25 incident tickets per week in ServiceNow and monitor application logs on Linux servers and Splunk. I work with L3 developers for fixes and take part in weekend release deployments and rollbacks. I wrote 6 shell scripts to automate daily health checks. My skills are Linux, Shell scripting (basic), SQL (Oracle), Git (basic) and ITIL basics. I am interested in moving to DevOps.
\`\`\`

## 7. Resume lines rewritten
Before: Reduced average ticket resolution time from 6 hours to 4 hours
\`\`\`
Reduced average ticket resolution time from 6 hours to 4 hours on a retail billing application.
\`\`\`
यह कैसे हुआ? अगर किसी script, automation या process change से हुआ तो बताओ, वो DevOps recruiters को पसंद आएगा।

Before: Responsible for L2 support of billing application used in 400+ retail stores
\`\`\`
Provide L2 support for a billing application used in 400+ retail stores.
\`\`\`

Before: Participated in weekend release deployments and rollbacks
\`\`\`
Supported weekend release deployments and rollbacks.
\`\`\`
महीने में कितने releases होते हैं? Deployment के लिए कौन सा tool या process use होता है? पता हो तो जोड़ दो।

## 8. Worth learning or showing
- Docker (containers)
- CI/CD tool जैसे Jenkins या GitHub Actions
- Cloud basics: AWS या Azure
- Ansible या Terraform
- Kubernetes basics

## 9. Biggest gap
DevOps recruiters CI/CD, Docker और cloud का काम देखना चाहते हैं, और आपके resume में इनमें से कुछ भी नहीं दिखता।

## 10. Questions to fill the gaps
- क्या आपने कोई CI/CD pipeline, Docker या cloud पर कोई छोटा project या course किया है?
- 6 shell scripts कौन सा daily काम करते हैं, और कितना समय बचता है?
- Weekend releases में आपका exact काम क्या होता है?
- क्या आपके पास कोई certificate है, जैसे AWS या Linux?

चाहो तो मैं किसी दूसरे role के लिए या आपके paste किए job post के लिए इसे दोबारा बना दूँ।
या आपका पूरा resume इन्हीं rules से लिख दूँ, [Name], [Phone] और [Email] आपके भरने के लिए खाली छोड़कर।
`

describe('readAnswer', () => {
  it('finds every paste part of a ChatGPT answer, fences taken off', () => {
    const a = readAnswer(CHATGPT)
    expect(a.found).toBe(6)
    expect(a.parts.naukriHeadline).toBe(
      'Content Writer | 4 years | 12 blog posts per month | Website copy for 5 client brands | Blog Writing, Website Copy, Social Media Captions, WordPress',
    )
    expect(a.parts.naukriSkills).toMatch(/^Blog Writing, Website Copy/)
    expect(a.parts.linkedinAbout).toContain('\n\n')
    expect(a.parts.gap).toMatch(/^Recruiters will look for proof/)
  })

  it('pairs each old resume line with its new one and the question under it', () => {
    const { rewrites } = readAnswer(CHATGPT)
    expect(rewrites).toHaveLength(3)
    expect(rewrites[0]).toEqual({
      before: 'Responsible for writing 12 blog posts per month for a travel website',
      after: 'Write 12 blog posts per month for a travel website.',
      ask: 'How many readers or page views do these posts get? Add it if you know.',
    })
    expect(rewrites[2]!.ask).toBe('')
  })

  it('reads a Hinglish answer by its English headings', () => {
    const a = readAnswer(HINGLISH)
    expect(a.found).toBe(6)
    expect(a.parts.naukriHeadline).toMatch(/^Application Support Engineer \(L2\) moving to DevOps/)
  })

  it('reads text copied off the screen: bold headings, no fences, After: lines', () => {
    const a = readAnswer(`**2. Naukri resume headline**
Data Analyst | 3 years | 12 Power BI dashboards

**3) Naukri key skills:**
SQL, Power BI, Excel

**7. Resume lines rewritten**
Before: Responsible for weekly reports
After: Built weekly reports for a banking client.

**8. Worth learning or showing**
1. Python
2. Tableau`)
    expect(a.parts.naukriHeadline).toBe('Data Analyst | 3 years | 12 Power BI dashboards')
    expect(a.parts.naukriSkills).toBe('SQL, Power BI, Excel')
    expect(a.rewrites).toEqual([{ before: 'Responsible for weekly reports', after: 'Built weekly reports for a banking client.', ask: '' }])
    // "1. Python" inside a part is a list item, not a heading.
    expect(a.parts.learn).toBe('1. Python\n2. Tableau')
    expect(a.found).toBe(3)
  })

  it('finds nothing in text that is not an answer', () => {
    expect(readAnswer('Here is my resume\nSQL, Excel').found).toBe(0)
    expect(readAnswer('').found).toBe(0)
  })
})
