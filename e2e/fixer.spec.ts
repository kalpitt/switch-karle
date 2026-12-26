/// <reference lib="dom" />
// The profile fixer (decided 2026-11-26; own-AI mode 2026-12-03). The page builds
// a prompt for the person's own AI and sends nothing: these tests check the prompt
// never holds a name, a phone number or an email, and that no request goes out.
import { expect, test, type Page } from '@playwright/test'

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
