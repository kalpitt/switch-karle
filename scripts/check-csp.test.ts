import { describe, expect, it } from 'vitest'
import { checkCspHtml } from './check-csp.mjs'

const VALID_CSP =
  "default-src 'self';connect-src 'self';img-src 'self' data:;font-src 'self';base-uri 'self';form-action 'none';object-src 'none';script-src 'self' 'sha256-BF0290pkb3jxQsE7z00xR8Imp8X34FLC88L0lkMnrGw=';style-src 'self' 'sha256-vv9IoKo7BSLbWcUHr3tNmfNVmm5L/9Cfn2H6LMk7/ow=';"

const VALID_PAGE = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta http-equiv="Content-Security-Policy" content="${VALID_CSP}">
  <link rel="stylesheet" href="/_astro/style.css">
  <script src="/_astro/app.js"></script>
</head>
<body>
  <img src="/icons/icon.svg" alt="App Icon">
</body>
</html>
`

describe('check-csp: valid baseline', () => {
  it('accepts a valid page meeting all CSP constraints', () => {
    const result = checkCspHtml(VALID_PAGE, 'index.html')
    expect(result.ok).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('fails when CSP meta element is completely missing', () => {
    const html = '<html><head><title>No CSP</title></head><body></body></html>'
    const result = checkCspHtml(html, 'index.html')
    expect(result.ok).toBe(false)
    expect(result.errors).toContain('check-csp: FAIL — index.html missing Content-Security-Policy meta element')
  })
})

describe('check-csp: directive validation holes', () => {
  it('catches unsafe-inline in default-src', () => {
    const badDefaultCsp = VALID_CSP.replace(
      /default-src [^;]+;/,
      "default-src 'self' 'unsafe-inline';",
    )
    const html = VALID_PAGE.replace(VALID_CSP, badDefaultCsp)
    const result = checkCspHtml(html, 'index.html')
    expect(result.ok).toBe(false)
    expect(result.errors).toContain("check-csp: FAIL — index.html default-src contains 'unsafe-inline'")
  })

  it('catches connect-src that is not exactly self', () => {
    const badCsp = VALID_CSP.replace("connect-src 'self'", "connect-src 'self' https://api.example.com")
    const html = VALID_PAGE.replace(VALID_CSP, badCsp)
    const result = checkCspHtml(html, 'index.html')
    expect(result.ok).toBe(false)
    expect(result.errors.some((e: string) => e.includes('connect-src is'))).toBe(true)
  })
})
