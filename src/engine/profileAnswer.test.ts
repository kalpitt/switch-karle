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
})
