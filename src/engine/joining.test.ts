import { describe, expect, it } from 'vitest'
import { joiningChecklist, type JoiningInput, type JoiningStepId, type JoiningWhen, EPF_CLAIM_SETTLE_DAYS, EPF_CLAIM_DEFICIENCY_DAYS } from './joining'

/**
 * Hand-derived goldens (round 6 spec, v2): all six combinations of the two
 * answers. An email is needed when the date of exit is not known to be marked,
 * or the relieving letter is not in hand; the other four steps always show.
 */
const ALL: JoiningStepId[] = ['mail-old-hr', 'link-kyc', 'scans', 'uan-day-1', 'form13']
const NO_MAIL: JoiningStepId[] = ['link-kyc', 'scans', 'uan-day-1', 'form13']

const cases: [JoiningInput, JoiningStepId[], Array<'doe' | 'relieving'>, boolean][] = [
  [{ pfExitMarked: 'unsure', relievingInHand: false }, ALL, ['doe', 'relieving'], true],
  [{ pfExitMarked: 'no', relievingInHand: false }, ALL, ['doe', 'relieving'], true],
  [{ pfExitMarked: 'unsure', relievingInHand: true }, ALL, ['doe'], true],
  [{ pfExitMarked: 'no', relievingInHand: true }, ALL, ['doe'], true],
  [{ pfExitMarked: 'yes', relievingInHand: false }, ALL, ['relieving'], true],
  [{ pfExitMarked: 'yes', relievingInHand: true }, NO_MAIL, [], false],
]

describe('joiningChecklist', () => {
  for (const [input, steps, mailAsks, ifSlow] of cases) {
    it(`{${input.pfExitMarked}, relieving ${input.relievingInHand}}: ${steps.length} steps, asks [${mailAsks.join(', ')}]`, () => {
      const plan = joiningChecklist(input)
      expect(plan.steps.map((s) => s.id)).toEqual(steps)
      expect(plan.mailAsks).toEqual(mailAsks)
      expect(plan.ifSlow).toBe(ifSlow)
    })
  }

  it('gives each step its fixed "when"', () => {
    const when: Record<JoiningStepId, JoiningWhen> = {
      'mail-old-hr': 'today',
      'link-kyc': 'today',
      scans: 'before-join',
      'uan-day-1': 'day-1',
      form13: 'after-join',
    }
    for (const [input] of cases) {
      for (const step of joiningChecklist(input).steps) {
        expect(step.when, step.id).toBe(when[step.id])
      }
    }
  })

  it('never shows more than five numbered steps (rule 9 exception, 2026-12-02)', () => {
    for (const [input] of cases) {
      expect(joiningChecklist(input).steps.length).toBeLessThanOrEqual(5)
    }
  })

  it('shows "if slow" exactly when there is an email to chase', () => {
    for (const [input] of cases) {
      const plan = joiningChecklist(input)
      expect(plan.ifSlow).toBe(plan.mailAsks.length > 0)
      expect(plan.steps[0]!.id === 'mail-old-hr').toBe(plan.mailAsks.length > 0)
    }
  })
})

describe('EPFO claim time limits (EPF Scheme 1952, para 72)', () => {
  it('settles a complete claim within 30 days and reports a deficiency within 20', () => {
    expect(EPF_CLAIM_SETTLE_DAYS).toBe(30)
    expect(EPF_CLAIM_DEFICIENCY_DAYS).toBe(20)
  })
})
