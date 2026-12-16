/// <reference lib="dom" />
// The profile fixer (decided 2026-11-26; own-AI mode 2026-12-03). The page builds
// a prompt for the person's own AI and sends nothing: these tests check the prompt
// never holds a name, a phone number or an email, and that no request goes out.
import { expect, test, type Page } from '@playwright/test'
import JSZip from 'jszip'

const RESUME = `Ravi Kumar Verma
ravi.verma@example.com | +91 98765 43210 | linkedin.com/in/raviverma

Technology Analyst, a large IT services company (2020 - 2025)
- Responsible for end-to-end delivery of weekly reports for a banking client.
- Built 12 Power BI dashboards used by the risk team.
- Wrote SQL queries to merge 3 data sources into one daily report.

Skills: SQL, Power BI, Excel, Python`

async function open(page: Page) {
  await page.goto('/fix-my-profile/')
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0)
}

function trackErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  return errors
}

test('a pasted resume becomes a prompt without name, phone, email or link, and nothing is sent', async ({ page }) => {
  const errors = trackErrors(page)
  const sent: string[] = []
  page.on('request', (r) => {
    if (r.method() !== 'GET') sent.push(`${r.method()} ${r.url()}`)
  })
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page)

  await page.getByLabel('Your resume').fill(RESUME)
  await expect(page.locator('[data-removed]')).toContainText('your name')
  await expect(page.locator('[data-removed]')).toContainText('phone')
  await page.getByLabel(/Role you want next/).fill('BI Developer')
  await page.locator('[data-fix-go]').click()

  await expect(page.getByRole('heading', { name: 'Your prompt is ready' })).toBeVisible()
  await page.getByRole('button', { name: 'Copy prompt' }).click()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toContain('Built 12 Power BI dashboards used by the risk team.')
  expect(copied).toContain('<role>BI Developer</role>')
  for (const secret of ['Ravi Kumar Verma', 'ravi.verma@example.com', '98765', 'linkedin.com']) {
    expect(copied).not.toContain(secret)
  }
  await expect(page.locator('[data-open-ai="chatgpt"]')).toHaveAttribute('href', 'https://chatgpt.com/')
  await expect(page.locator('[data-open-ai="gemini"]')).toHaveAttribute('href', 'https://gemini.google.com/app')

  // A job post goes into the prompt too.
  await page.getByRole('button', { name: /Add one job post/ }).click()
  await page.getByLabel('Paste the job post').fill('Talent Acquisition Specialist. We need 3+ years hiring.')
  await expect(page.locator('[data-fix-prompt]')).toContainText('Talent Acquisition Specialist')

  // Nothing leaves the page, and nothing is saved on the device.
  expect(sent).toEqual([])
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('switchkarle.')))).toEqual([])
  expect(errors).toEqual([])
})

test('the add-ons: notice answer and a share link with no resume in it', async ({ page }) => {
  await open(page)
  await page.getByLabel('Your resume').fill(RESUME)
  await page.locator('[data-fix-go]').click()
  await expect(page.locator('[data-fix-result]')).toBeVisible()

  await page.getByRole('button', { name: /when can you join/i }).click()
  await page.getByRole('button', { name: '90 days' }).click()
  await expect(page.getByText(/My notice period is 90 days/)).toBeVisible()
  // Back after a career break (2026-12-16): its own honest line, not "my last role ended recently".
  await page.getByRole('button', { name: 'Back after a career break' }).click()
  await expect(page.getByText(/I took a career break from \[month, year\] to \[month, year\]/)).toBeVisible()
  await expect(page.getByText(/My last role ended recently/)).toHaveCount(0)

  const href = (await page.locator('[data-fix-share]').getAttribute('href'))!
  expect(href.startsWith('https://wa.me/?text=')).toBe(true)
  const text = decodeURIComponent(href.slice('https://wa.me/?text='.length))
  expect(text).toContain('/fix-my-profile/')
  expect(text).not.toContain('SQL')
})

test('the button waits for a whole resume', async ({ page }) => {
  await open(page)
  await page.getByLabel('Your resume').fill('Data analyst, five years.')
  await expect(page.getByText(/looks incomplete/)).toBeVisible()
  await page.locator('[data-fix-go]').click({ force: true })
  await expect(page.locator('[data-fix-result]')).toHaveCount(0)
})

/** A one-page PDF with real text in it, small enough to write by hand. */
function tinyPdf(lines: string[]): Buffer {
  const stream = `BT /F1 11 Tf 50 780 Td 14 TL ${lines.map((l) => `(${l.replace(/[()\\]/g, '')}) '`).join(' ')} ET`
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let out = '%PDF-1.4\n'
  const offsets: number[] = []
  objs.forEach((o, i) => {
    offsets.push(out.length)
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = out.length
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(out, 'latin1')
}

async function tinyDocx(lines: string[]): Promise<Buffer> {
  const zip = new JSZip()
  zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  )
  zip.file(
    '_rels/.rels',
    '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  )
  const paras = lines.map((l) => `<w:p><w:r><w:t xml:space="preserve">${l}</w:t></w:r></w:p>`).join('')
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paras}</w:body></w:document>`,
  )
  return zip.generateAsync({ type: 'nodebuffer' })
}

const FILE_LINES = [
  'Pooja Sharma',
  'Customer Support Team Lead, a BPO in Indore (2021 - 2025)',
  'Prepared daily MIS reports in Excel for 3 managers.',
  'Handled escalations for a telecom client.',
]

test('a PDF resume is read in the browser, with no console error', async ({ page }) => {
  const errors = trackErrors(page)
  await open(page)
  await page.locator('[data-resume-file]').setInputFiles({ name: 'resume.pdf', mimeType: 'application/pdf', buffer: tinyPdf(FILE_LINES) })
  await expect(page.getByLabel('Your resume')).toHaveValue(/Prepared daily MIS reports in Excel for 3 managers\./)
  await expect(page.locator('[data-removed]')).toContainText('your name')
  expect(errors).toEqual([])
})

test('a Word resume is read in the browser', async ({ page }) => {
  await open(page)
  await page.locator('[data-resume-file]').setInputFiles({
    name: 'resume.docx',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    buffer: await tinyDocx(FILE_LINES),
  })
  await expect(page.getByLabel('Your resume')).toHaveValue(/Handled escalations for a telecom client\./)
})

test('an old .doc file gets a plain answer', async ({ page }) => {
  await open(page)
  await page.locator('[data-resume-file]').setInputFiles({ name: 'resume.doc', mimeType: 'application/msword', buffer: Buffer.from('x') })
  await expect(page.getByText(/only read PDF, Word \(\.docx\) or a photo/)).toBeVisible()
})

test('a photo of a resume is read on the device, and nothing is sent', async ({ page, browser }) => {
  test.setTimeout(120_000)
  // Draw a resume as a picture, the way a phone photo or a scan arrives.
  const painter = await browser.newPage({ viewport: { width: 900, height: 500 } })
  await painter.setContent(
    `<body style="margin:40px;font:22px Arial;background:#fff;color:#000">${['Meena Joshi', ...FILE_LINES].map((l) => `<p>${l}</p>`).join('')}</body>`,
  )
  const png = await painter.screenshot()
  await painter.close()

  const errors = trackErrors(page)
  const offSite: string[] = []
  await open(page)
  page.on('request', (r) => {
    if (!r.url().startsWith(new URL(page.url()).origin) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) offSite.push(r.url())
  })
  await page.locator('[data-resume-file]').setInputFiles({ name: 'Meena_Joshi_resume.png', mimeType: 'image/png', buffer: png })
  await expect(page.getByLabel('Your resume')).toHaveValue(/daily MIS reports in Excel/, { timeout: 90_000 })
  await expect(page.getByText(/Scans can have mistakes/)).toBeVisible()
  await expect(page.locator('[data-removed]')).toContainText('your name')
  expect(offSite).toEqual([])
  expect(errors).toEqual([])
})

test('a scanned PDF (pictures, no text) is read on the device', async ({ page, browser }) => {
  test.setTimeout(120_000)
  const painter = await browser.newPage({ viewport: { width: 900, height: 500 } })
  await painter.setContent(`<body style="margin:40px;font:22px Arial;background:#fff">${FILE_LINES.map((l) => `<p>${l}</p>`).join('')}</body>`)
  const png = (await painter.screenshot()).toString('base64')
  // The same lines as a picture inside a PDF: what a phone scanner app makes.
  await painter.setContent(`<img src="data:image/png;base64,${png}" style="width:100%">`)
  const pdf = await painter.pdf()
  await painter.close()

  const errors = trackErrors(page)
  await open(page)
  await page.locator('[data-resume-file]').setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: pdf })
  await expect(page.getByLabel('Your resume')).toHaveValue(/escalations for a telecom client/, { timeout: 90_000 })
  await expect(page.getByText(/Scans can have mistakes/)).toBeVisible()
  expect(errors).toEqual([])
})

const ANSWER = `## 1. Roles I fit best
1. Data Analyst: strong fit.

## 2. Naukri resume headline
\`\`\`
Technology Analyst | 12 Power BI dashboards | SQL, Power BI, Excel
\`\`\`

## 3. Naukri key skills
\`\`\`
SQL, Power BI, Excel, Python
\`\`\`

## 7. Resume lines rewritten
Before: Responsible for end-to-end delivery of weekly reports for a banking client.
\`\`\`
Delivered weekly reports for a banking client, end to end.
\`\`\`
How many reports a week? Add it if you know.`

test('the AI answer pasted back becomes steps, and nothing is sent', async ({ page }) => {
  const errors = trackErrors(page)
  const sent: string[] = []
  page.on('request', (r) => {
    if (r.method() !== 'GET') sent.push(`${r.method()} ${r.url()}`)
  })
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page)
  await page.getByLabel('Your resume').fill(RESUME)
  await page.locator('[data-fix-go]').click()

  await page.getByLabel('The AI’s whole answer').fill('just some text')
  await expect(page.getByText(/could not find the parts/)).toBeVisible()

  await page.getByLabel('The AI’s whole answer').fill(ANSWER)
  await expect(page.locator('[data-steps-progress]')).toHaveText('0 of 3 done')
  await expect(page.locator('[data-step="naukriHeadline"] [data-step-text]')).toHaveText(
    'Technology Analyst | 12 Power BI dashboards | SQL, Power BI, Excel',
  )
  await expect(page.locator('[data-step="naukriHeadline"]')).toContainText('of 250 characters')
  await page.locator('[data-step="naukriHeadline"]').getByRole('button', { name: 'Copy' }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Technology Analyst | 12 Power BI dashboards | SQL, Power BI, Excel')

  await page.locator('[data-step-done]').click()
  await expect(page.locator('[data-step="naukriSkills"]')).toBeVisible()
  await page.locator('[data-step-done]').click()
  await expect(page.locator('[data-step="rewrites"]')).toContainText('Delivered weekly reports for a banking client, end to end.')
  await page.locator('[data-step-done]').click()
  await expect(page.getByText('All done.')).toBeVisible()
  await expect(page.locator('[data-steps-progress]')).toHaveText('3 of 3 done')

  expect(sent).toEqual([])
  expect(errors).toEqual([])
})

test('a resume from the AI gets the name added on the phone and prints alone', async ({ page }) => {
  const errors = trackErrors(page)
  const sent: string[] = []
  page.on('request', (r) => {
    if (r.method() !== 'GET') sent.push(`${r.method()} ${r.url()}`)
  })
  await open(page)
  await page.getByLabel('Your resume').fill(RESUME)
  await page.locator('[data-fix-go]').click()

  await page.getByLabel('The resume your AI wrote').fill('# [Name]\n[Phone] | [Email] | [LinkedIn URL]\n\n## Experience\n- Built 12 Power BI dashboards used by the risk team.')
  await page.getByLabel('Your name').fill('Meena Joshi')
  await page.getByLabel('Phone').fill('98765 43210')
  await page.getByLabel('Email').fill('meena@example.com')
  await expect(page.locator('[data-resume-blanks]')).toHaveText(/\[LinkedIn URL\]/)

  await page.evaluate(() => {
    window.print = () => {
      ;(window as unknown as { printed: string }).printed = `${document.title}|${document.body.className}`
    }
  })
  await page.locator('[data-resume-save]').click()
  expect(await page.evaluate(() => (window as unknown as { printed: string }).printed)).toMatch(/^Meena Joshi Resume\|.*print-resume/)

  // In print, only the resume shows.
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('[data-print-resume] h1')).toHaveText('Meena Joshi')
  await expect(page.locator('[data-print-resume]')).toContainText('98765 43210 | meena@example.com')
  await expect(page.locator('[data-fix-resume]')).toBeHidden()
  expect(sent).toEqual([])
  expect(errors).toEqual([])
})
