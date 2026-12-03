import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { noticeTracker } from '../engine/noticeTracker'

const toolsDir = dirname(fileURLToPath(import.meta.url))
const trackerSrc = readFileSync(join(toolsDir, 'notice-tracker', 'index.tsx'), 'utf8')

/**
 * PRODUCT rule 1 (2026-12-03): the notice checklist opens on its question, not
 * on a sample countdown. Before 2026-12-03 it showed a worked example behind an
 * Example tag; reviewers kept reading that countdown as their own.
 */
describe('notice-tracker opens on its question', () => {
  it('starts with no resign date and no notice period', () => {
    expect(trackerSrc).toMatch(/resignDate: '', noticePeriodDays: NaN/)
    // Only the shared record (the visitor's own answer) may fill the notice period.
    expect(trackerSrc).toMatch(/noticePeriodDays: job\.noticePeriodDays \?\? NaN/)
  })

  it('shows no answer until both are filled in', () => {
    expect(trackerSrc).toMatch(/const waiting = !draft\.resignDate \|\| !\(draft\.noticePeriodDays > 0\)/)
    expect(trackerSrc).toMatch(/waiting=\{waiting \? t\('wait\.notice-tracker'\) : undefined\}/)
    expect(trackerSrc).not.toMatch(/sample=\{/)
  })

  it('the engine arithmetic is unchanged', () => {
    const result = noticeTracker({ resignDate: '2026-03-15', noticePeriodDays: 90, asOf: '2026-03-15' })
    // 15 March + 90 = 13 June; 90 days left on the resignation day itself.
    expect(result.daysLeftOnNotice).toBe(90)
    expect(result.served).toBe(false)
  })
})
