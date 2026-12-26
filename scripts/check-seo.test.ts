import { describe, expect, it } from 'vitest'
import { checkAnalytics, checkHtmlHead, checkRobots } from './check-seo.mjs'

const VALID_HEAD = `
<!DOCTYPE html>
<html lang="en">
<head>
  <link rel="canonical" href="https://switchkarle.in/decoder/">
  <meta property="og:title" content="Switch Karle — CTC Decoder">
  <meta property="og:description" content="Decode your salary structure">
  <meta property="og:url" content="https://switchkarle.in/decoder/">
  <meta property="og:image" content="https://switchkarle.in/og/decoder.png">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="alternate" hreflang="hi" href="https://switchkarle.in/hi/decoder/">
  <link rel="alternate" hreflang="en" href="https://switchkarle.in/decoder/">
  <title>Switch Karle — CTC Decoder</title>
</head>
<body></body>
</html>
`

describe('check-seo: head contract and valid input', () => {
  it('accepts a valid HTML route with all required head tags and title', () => {
    const titles = new Map()
    const result = checkHtmlHead(VALID_HEAD, 'decoder/index.html', titles)
    expect(result.ok).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('fails when a required head tag is missing', () => {
    const missingCanonical = VALID_HEAD.replace(/<link rel="canonical"[^>]+>/, '')
    const result = checkHtmlHead(missingCanonical, 'decoder/index.html', new Map())
    expect(result.ok).toBe(false)
    expect(result.errors).toContain('check-seo: FAIL — decoder/index.html missing canonical')
  })
})

describe('check-seo: no-analytics holes', () => {
  it('catches script sources from analytics providers', () => {
    const gtm = '<script src="https://www.googletagmanager.com/gtag/js?id=G-123"></script>'
    expect(checkAnalytics(gtm, 'index.html').ok).toBe(false)

    const ga = '<script src="https://www.google-analytics.com/analytics.js"></script>'
    expect(checkAnalytics(ga, 'index.html').ok).toBe(false)

    const plausible = '<script defer data-domain="example.com" src="https://plausible.io/js/script.js"></script>'
    expect(checkAnalytics(plausible, 'index.html').ok).toBe(false)

    const umami = '<script defer src="https://cloud.umami.is/script.js" data-website-id="123"></script>'
    expect(checkAnalytics(umami, 'index.html').ok).toBe(false)

    const clarity = '<script src="https://www.clarity.ms/tag/xyz123"></script>'
    expect(checkAnalytics(clarity, 'index.html').ok).toBe(false)
  })
})

describe('check-seo: robots and sitemap contracts', () => {
  it('rejects robots.txt blocking the site with Disallow: /', () => {
    const robots = 'User-agent: *\nDisallow: /\n'
    expect(checkRobots(robots).ok).toBe(false)
  })
})
