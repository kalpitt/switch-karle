import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { en } from '../i18n/en'

const toolsDir = dirname(fileURLToPath(import.meta.url))
const door = readFileSync(join(toolsDir, 'plan', 'index.tsx'), 'utf8')

/**
 * Source-text guards, in the style of `currentJob.test.ts`. They pin the two
 * splits Phase 0 is easiest to get wrong: one home per fact, and no outbound
 * action before its date.
 */
describe('the door writes each fact to its own record', () => {
  it('never stores join date, notice period, work week or Act coverage in the plan', () => {
    // A second copy is how someone types a join date once and sees two
    // different gratuity dates. Every savePlan call is checked, not just one.
    for (const call of door.match(/savePlan\([\s\S]*?\)\n/g) ?? []) {
      expect(call).not.toMatch(/joinDate|noticePeriodDays|workWeekDays|coveredByAct/)
    }
  })

  it('asks for no money on the way to a date: rule 11 puts it behind "what this is worth"', () => {
    // The one money field lives in WorthPanel, and WorthPanel is drawn only
    // where a resign date already exists: the recap and the return screen.
    const worthPanel = door.match(/function WorthPanel\([\s\S]*?\n\}\n/)?.[0] ?? ''
    expect(worthPanel).toMatch(/<MoneyField/)
    expect(door.match(/<MoneyField/g)).toHaveLength(1)
    expect(door).not.toMatch(/monthlyGross|monthlyBasic[^D]/)
    const screens = door.match(/export function Plan\([\s\S]*?\n\}\n/)?.[0] ?? ''
    expect(screens).not.toMatch(/<MoneyField|<WorthPanel/)
    const recap = door.match(/function Recap\([\s\S]*?\n\}\n/)?.[0] ?? ''
    const returnScreen = door.match(/function ReturnScreen\([\s\S]*?\n\}\n/)?.[0] ?? ''
    expect(recap).toMatch(/<WorthPanel/)
    expect(returnScreen).toMatch(/<WorthPanel/)
    // Basic + DA, never plain basic: the gratuity engine is on basic + DA.
    expect(worthPanel).toMatch(/t\('gratuity\.basic'\)/)
    expect(en['gratuity.basic']).toBe('Monthly basic + DA')
  })
})
