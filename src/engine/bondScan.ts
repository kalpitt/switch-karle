export type BondFlagId =
  | 'original-certificates'
  | 'post-exit-noncompete'
  | 'training-bond'
  | 'liquidated-damages'
  | 'probation-extend'

export interface BondFlag {
  id: BondFlagId
  severity: 'red' | 'amber'
}

interface Rule {
  id: BondFlagId
  severity: 'red' | 'amber'
  test: (text: string) => boolean
}

/**
 * A bond worded without the word "bond": leaving before a set time costs money
 * (2026-12-26: "If you resign within two years of joining, you will pay the
 * company Rs. 3,00,000" got the green tick). The payment, the leaving and the
 * time must sit in one sentence, or the payment's sentence and the one before
 * it, so a CTC figure and an unrelated "within 12 months" elsewhere do not
 * add up to a bond. "Leave" counts only as something a person does ("if you
 * leave"), never as days off. A joining, sign-on, relocation or retention
 * amount paid back is a clawback, which has its own tool, unless training is
 * named.
 */
const EXIT =
  /\b(?:resign\w*|quit\w*|separat\w*|exit\w*\s+(?:the\s+)?(?:company|organi[sz]ation|employment)|(?:you|employees?|he|she|they)\s+(?:(?:shall|will|may|should|must|do|does|choose\s+to|decide\s+to)\s+)?leav(?:e|es|ing)\b)/i
const BY_A_TIME =
  /(?:within|before|prior\s+to)\s+(?:completing\s+|completion\s+of\s+|the\s+end\s+of\s+)?(?:\w+\s+)?(?:months?|years?)|before\s+that|minimum\s+(?:service|period\s+of\s+service|tenure)|lock[\s-]?in|bond\s+period/i
const PAYMENT =
  /\b(?:pay|pays|paying|reimburse\w*|refund\w*|repay\w*|compensate\w*|liable)\b.{0,60}(?:\brs\b|₹|\binr\b|rupees|training\s+costs?)|(?:\brs\b|₹|\binr\b)\s?[\d,]+.{0,30}\b(?:(?:shall|will)\s+be|is|are)\s+(?:payable|recovered|recoverable)\b/i
/** The employer paying the employee ("the company will pay your dues") is not a bond. */
const EMPLOYER_PAYS = /\b(?:company|employer|organi[sz]ation|we)\s+(?:shall|will|may|would)\s+(?:pay|reimburse|refund)\w*/gi
const CLAWBACK = /(?:joining|sign[\s-]?on|relocation|retention)\s+(?:bonus|amount|allowance)/i

function sentences(text: string): string[] {
  return text
    .replace(/\b(rs|no|mr|ms|dr)\./gi, '$1')
    .split(/(?<=[.;!?])\s+|\n+/)
    .filter((x) => x.trim() !== '')
}

function minimumServiceClause(t: string): boolean {
  const all = sentences(t)
  return all.some((cur, i) => {
    if (!PAYMENT.test(cur.replace(EMPLOYER_PAYS, '')) || (CLAWBACK.test(cur) && !/train/i.test(cur))) return false
    const near = `${all[i - 1] ?? ''} ${cur}`
    return EXIT.test(near) && BY_A_TIME.test(near)
  })
}

const RULES: Rule[] = [
  {
    id: 'original-certificates',
    severity: 'red',
    test: (t) =>
      /original\s+(?:degree|certificates?|mark\s*sheets?)/i.test(t) &&
      /(?:deposit|submit|surrender|retain|withhold|keep)/i.test(t),
  },
  {
    id: 'post-exit-noncompete',
    severity: 'red',
    test: (t) =>
      /(?:after\s+(?:leaving|cessation|resignation)|post[\s-]?employment)/i.test(t) &&
      /(?:not\s+(?:join|work\s+with|take\s+up)|non[\s-]?compete|restrain)/i.test(t),
  },
  {
    id: 'training-bond',
    severity: 'amber',
    test: (t) =>
      /(?:service\s+bond|training\s+bond|bond\s+amount|liquidated\s+damages.{0,40}train)/i.test(t) || minimumServiceClause(t),
  },
  {
    id: 'liquidated-damages',
    severity: 'amber',
    test: (t) => /liquidated\s+damages/i.test(t) || /penalty\s+of\s+(?:rs\.?|₹)/i.test(t),
  },
  {
    id: 'probation-extend',
    severity: 'amber',
    test: (t) => /probation/i.test(t) && /(?:extend|at\s+the\s+(?:sole\s+)?discretion)/i.test(t),
  },
]

/**
 * Scan pasted appointment-letter text for bond / restraint patterns.
 *
 * CANDIDATE / not a holding: Indian courts have treated (i) s.74 liquidated
 * damages as a ceiling that needs proof of actual loss (*Kailash Nath
 * Associates v. DDA*), and (ii) a training bond's fixed sum as recoverable
 * only for real training and proved loss (*Sicpa India v. Manas Pratim Deb*).
 * Case law is fact-specific. This scanner is a packing list, not legal
 * advice. Retaining original degrees is widely treated as unlawful restraint
 * — still not a substitute for a lawyer.
 *
 * 2026-11-28: *Vijaya Bank v. Prashant B. Narnaware*, Supreme Court, 2025 INSC
 * 691, 14 May 2025 (https://indiankanoon.org/doc/42763766/): a 3-year
 * minimum-service clause with ₹2 lakh payable on early resignation "does not
 * amount to restraint of trade nor is it opposed to public policy" (para 35).
 * The sum is still a ceiling that needs proof of loss.
 *
 * Citations checked 2026-10-24 against the judgment texts (Indian Kanoon
 * mirror):
 * - Kailash Nath Associates v. DDA, Supreme Court, 9 Jan 2015, (2015) 4 SCC
 *   136 (R.F. Nariman, J.), para 43: the named sum is "the upper limit";
 *   "damage or loss caused is a sine qua non for the applicability of the
 *   Section"; where loss can be proved "such proof is not dispensed with",
 *   and only where it is "difficult or impossible to prove" may a genuine
 *   pre-estimate be awarded. https://indiankanoon.org/doc/70828540/
 * - Sicpa India Ltd v. Manas Pratim Deb, Delhi High Court, RFA No. 596/2002,
 *   17 Nov 2011 (Valmiki J. Mehta, J.): liquidated damages "in the nature of
 *   penalty" are "only the upper limit of damages which are awarded once
 *   actual damages are proved"; on the facts "there was no training which was
 *   imparted" — the trips were commercial. The trial court dismissed the
 *   employer's suit for ₹3,95,170 on two ₹2,00,000 bonds, letting it only
 *   adjust the ₹44,330 it owed the employee; the High Court dismissed the
 *   appeal.
 *   It does NOT draw a line between specialised training and onboarding; the
 *   earlier wording here said it did. https://indiankanoon.org/doc/116592600/
 * Still lawyer territory: these are one Supreme Court and one single-judge
 * High Court decision, and later cases were not surveyed.
 */
export function scanBondClause(offerText: string): BondFlag[] {
  const text = offerText.trim()
  if (!text) return []
  return RULES.filter((r) => r.test(text)).map((r) => ({ id: r.id, severity: r.severity }))
}
