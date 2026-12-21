import type { Regime } from './types'
import { computeTax } from './tax'

export interface EsopRealityInput {
  shares: number
  /** Per-share strike / exercise price. */
  strike: number
  /**
   * Per-share fair market value at exercise. For unlisted shares the number
   * that appears on Form 16 is a Rule-15 valuation, not the last funding
   * round and not the employee’s guess. VERIFIED: 2026-09-27 | Source:
   * Income-tax Rules, 2026 (G.S.R. 198(E))
   * https://www.incometaxindia.gov.in/documents/81799/11848482/En-Notified-IT-Rules-2026-20-03-2026.pdf
   * Rule 15 (replaces Rule 3 of the Income-tax Rules, 1962) | FY: 2026-27
   */
  fmv: number
  cliffMonths: number
  /** Total vest period from grant (months). */
  vestMonths: number
  /**
   * How the grant letter actually vests. `monthly` is straight-line; `annual`
   * releases one equal tranche at the cliff and one on each anniversary after
   * it, which is what most Indian letters say. Defaults to `monthly` — the
   * reading this model had before the option existed.
   */
  vestCadence?: VestCadence
  liquid: boolean
  taxableIncomeWithoutPerq: number
  regime: Regime
}

export type VestCadence = 'monthly' | 'annual'

export interface VestRow {
  month: number
  vestedShares: number
  stillCliffed: boolean
}

export interface EsopRealityResult {
  perquisitePerShare: number
  perquisiteTotal: number
  exerciseCost: number
  /** Marginal tax on the perquisite via computeTax difference. */
  taxOnPerq: number
  /** Cash you must find at exercise: strike × shares + tax on perquisite. */
  cashNeeded: number
  underwater: boolean
  vestTable: VestRow[]
  /** True when the grant is not liquid (post-exit exercise window caveat). */
  postExitWindowNote: boolean
}

function clampNonNeg(n: number): number {
  if (!Number.isFinite(n)) return 0
  return Math.max(0, n)
}

/** Equal annual tranches over the vest period; at least one. */
function trancheCount(vestMonths: number): number {
  return Math.max(1, Math.round(vestMonths / 12))
}

/**
 * Shares vested at `month`. `monthly` is straight-line `shares × month /
 * vestMonths` once the cliff passes.
 *
 * `annual` steps: equal tranches land on each anniversary of the grant, and
 * nothing is released until the cliff passes, at which point everything accrued
 * so far is released at once. Nothing accrues between two anniversaries however
 * long you stayed.
 *
 * The tranches count from the grant, not from the cliff. Counting from the
 * cliff silently lost one tranche on any cliff other than twelve months: a
 * 24-month cliff on a 48-month grant finished at 750 of 1000 shares, and a
 * 6-month cliff skipped the real anniversaries entirely. It was right for the
 * common one-year cliff, which is why nothing caught it.
 *
 * Neither reading parses your grant letter — it is the letter that decides.
 */
function vestedAtMonth(
  shares: number,
  cliffMonths: number,
  vestMonths: number,
  month: number,
  cadence: VestCadence,
): { vestedShares: number; stillCliffed: boolean } {
  const stillCliffed = month < cliffMonths
  if (stillCliffed) return { vestedShares: 0, stillCliffed }
  if (vestMonths <= 0) return { vestedShares: shares, stillCliffed }
  if (cadence === 'annual') {
    // "Fully vests by" is the end of the schedule, whatever the tranche arithmetic:
    // an 18-month grant rounds to two yearly tranches and only one anniversary has
    // passed at month 18, which read as half the grant at the date it is all yours.
    if (month >= vestMonths) return { vestedShares: shares, stillCliffed }
    const tranches = trancheCount(vestMonths)
    const landed = Math.floor(month / 12)
    const vested = Math.min(tranches, Math.max(0, landed))
    return { vestedShares: Math.min(shares, (shares * vested) / tranches), stillCliffed }
  }
  return { vestedShares: Math.min(shares, shares * (month / vestMonths)), stillCliffed }
}

/**
 * ESOP exercise economics: perquisite at exercise, tax, vest schedule.
 *
 * Perquisite at exercise = (FMV on the exercise date − amount actually paid)
 * × shares, taxed as salary at slab rates. s.17(1)(d) makes "the value of any
 * specified security or sweat equity shares allotted or transferred ... free
 * of cost or at concessional rate" a perquisite; s.17(4)(h) values it at "the
 * fair market value ... on the date on which the option is exercised by the
 * assessee, as reduced by the amount actually paid by, or recovered from, the
 * assessee". (Old Act: s.17(2)(vi) — the earlier recollection cited that.)
 * VERIFIED: 2026-10-24 | Source: Income-tax Act, 2025 (No. 30 of 2025) as enacted, Gazette of India Extraordinary Part II s.1 No. 35, 21-Aug-2025 (CG-DL-E-22082025-265620), read from ICAI's copy https://resource.cdn.icai.org/87647dtc-aps2139-inceome-tax-act-2025.pdf §17(1)(d) §17(4)(h) | FY: 2026-27
 * VERIFIED: 2026-11-28 | Re-read in ICAI's April 2026 edition of the Act as
 * amended by the Finance Act 2026: s.17, s.289, s.391 and s.392 carry no
 * Finance Act 2026 amendment (the Finance Bill 2026 has no clause on them).
 * Unlisted shares: FMV is "such value ... as determined by a merchant banker
 * on the specified date" (Rules 2026, Rule 15(6)(d); Category I SEBI merchant
 * banker, Rule 15(8)(g); a date up to 180 days before exercise, Rule 15(8)(l)).
 *
 * Stops at exercise — sale is a separate capital-gains event. Eligible-startup
 * deferral is NOT modelled. Under s.392(3) with s.289(3) (old s.192(1C)) an
 * eligible start-up under s.140 pays the tax, at the rates of the year of
 * allotment, within fourteen days of the earliest of (a) "the expiry of sixty
 * months from the end of the relevant tax year", (b) the sale of the shares,
 * or (c) "the assessee ceasing to be the employee". It changes when the tax is
 * due, not how much: and leaving the job is itself a trigger, so for a job
 * switcher the deferral ends on exit. Same source, §392(3) §289(3) §391(2).
 */
export function esopReality(input: EsopRealityInput): EsopRealityResult {
  const shares = clampNonNeg(input.shares)
  const strike = clampNonNeg(input.strike)
  const fmv = clampNonNeg(input.fmv)
  const cliffMonths = Math.round(clampNonNeg(input.cliffMonths))
  const vestMonths = Math.max(cliffMonths, Math.round(clampNonNeg(input.vestMonths)))
  const taxableIncomeWithoutPerq = clampNonNeg(input.taxableIncomeWithoutPerq)

  const perquisitePerShare = Math.max(0, fmv - strike)
  const perquisiteTotal = perquisitePerShare * shares
  const exerciseCost = strike * shares
  const underwater = fmv < strike && shares > 0

  const taxBefore = computeTax(taxableIncomeWithoutPerq, input.regime).totalTax
  const taxAfter = computeTax(taxableIncomeWithoutPerq + perquisiteTotal, input.regime).totalTax
  const taxOnPerq = taxAfter - taxBefore

  const cadence: VestCadence = input.vestCadence ?? 'monthly'
  const anniversaries: number[] = []
  if (cadence === 'annual') {
    for (let m = Math.max(cliffMonths, 12); m < vestMonths; m += 12) anniversaries.push(m)
  }
  const boundaryMonths = [...new Set([0, cliffMonths, ...anniversaries, vestMonths])].sort((a, b) => a - b)
  const vestTable = boundaryMonths.map((month) => ({
    month,
    ...vestedAtMonth(shares, cliffMonths, vestMonths, month, cadence),
  }))

  return {
    perquisitePerShare,
    perquisiteTotal,
    exerciseCost,
    taxOnPerq,
    cashNeeded: exerciseCost + taxOnPerq,
    underwater,
    vestTable,
    postExitWindowNote: !input.liquid,
  }
}
