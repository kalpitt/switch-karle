import type { StateCode } from '../engine/types'

/**
 * Where every statutory rule the tools use comes from, and when it was last
 * checked. The one home for that question on the page: the receipt line under
 * each verdict, the footer chip and the "How we check numbers" page all read
 * this file.
 *
 * This file re-exposes what the engine already says. Each entry is copied from
 * a `VERIFIED:` or `CANDIDATE` marker in `src/engine/*.ts` (named in `where`),
 * or from `docs/ARCHITECTURE.md` / `docs/DECISIONS.md` where the code carries
 * no date of its own. It never adds a number, a rate or a citation. To change
 * a status, change the marker in the engine first, with the primary source in
 * hand, and then this entry. February ritual (Union Budget): re-open every
 * entry, re-check it against its source, and move its `checked` date.
 *
 * `checked` is the date the rule was last read against the document named in
 * `citation`. For an `unsettled` or `unchecked` entry it is the date it was last looked at
 * and left open; for a `convention` it is the date the code labelled it one.
 */
/**
 * `unsettled`: the Act's text and the courts leave the point open (a High
 * Court split, say), so the site gives the safe reading and says so.
 * `unchecked`: the primary document could not be opened yet.
 * (Until 2026-11-28 these were `awaiting-lawyer` and `awaiting-ca`; Kalpit
 * decided that day that an AI specialist review against primary sources
 * closes the chartered-accountant items, see docs/DECISIONS.md.)
 */
export type SourceStatus = 'verified' | 'unsettled' | 'unchecked' | 'convention'

export interface SourceEntry {
  id: string
  /** Short document name for the receipt line, Latin script in both languages. */
  doc: string
  /** Section, rule or item within `doc`, as the code cites it. Empty when the doc is the whole source. */
  section: string
  /**
   * The citation, as written in the code's marker. References only, no prose:
   * it shows untranslated on Hindi pages. Empty when no document applies.
   */
  citation: string
  /** True when `sourceNote.<id>` in the dictionaries says what the rule rests on, or what is still open. */
  note?: true
  /** The primary document, when the code names one. */
  url?: string
  status: SourceStatus
  /** ISO date, `YYYY-MM-DD`. */
  checked: string
  /** Where the marker lives, for whoever re-checks it. */
  where: string
}

const ITA_2025_PDF =
  'https://www.incometaxindia.gov.in/documents/d/guest/income_tax_act_2025_as_amended_by_fa_act_2026-pdf'
const ITA_2025_ICAI = 'https://resource.cdn.icai.org/87647dtc-aps2139-inceome-tax-act-2025.pdf'
const IT_RULES_2026 =
  'https://www.incometaxindia.gov.in/documents/81799/11848482/En-Notified-IT-Rules-2026-20-03-2026.pdf'
// The Act as published in the Gazette of India, 29 Sep 2020. The IndiaCode PDF it replaced
// (indiacode.nic.in/bitstream/123456789/16823/1/aA2020-36.pdf) redirects to IndiaCode's home
// page since that site moved to indiacode.gov.in; checked 2026-12-19 that every section cited
// below (2(88), 53(1)-(3) and Explanation 3, 54, 56(3)-(5), 164) is in this copy.
const SS_CODE = 'https://egazette.gov.in/WriteReadData/2020/222111.pdf'
const IR_CODE = 'https://www.labour.gov.in/static/uploads/2025/07/682a44b5426bff2c1f4943ee1b2fd566.pdf'
const WAGES_CODE = 'https://www.labour.gov.in/static/uploads/2025/06/c328da14bbb15fc4ad571dc33e7a4ab3.pdf'

export const SOURCES: readonly SourceEntry[] = [
  // ── Income tax ────────────────────────────────────────────────────────────
  {
    id: 'ita-new-regime',
    doc: 'Income-tax Act, 2025',
    section: 's.202',
    citation: 'Income-tax Act, 2025 (as amended by the Finance Act 2026) s.202',
    url: ITA_2025_PDF,
    status: 'verified',
    checked: '2026-08-23',
    where: 'src/engine/tax.ts',
  },
  {
    id: 'ita-rebate',
    doc: 'Income-tax Act, 2025',
    section: 's.156',
    citation: 'Income-tax Act, 2025 (as amended by the Finance Act 2026) s.156',
    url: ITA_2025_PDF,
    status: 'verified',
    checked: '2026-08-23',
    where: 'src/engine/tax.ts',
  },
  {
    id: 'ita-salary-deductions',
    doc: 'Income-tax Act, 2025',
    section: 's.19',
    citation: 'Income-tax Act, 2025 (as amended by the Finance Act 2026) s.19',
    url: ITA_2025_PDF,
    status: 'verified',
    checked: '2026-08-23',
    where: 'src/engine/tax.ts, src/engine/salary.ts',
  },
  {
    id: 'ita-deduction-cap',
    doc: 'Income-tax Act, 2025',
    section: 's.123',
    citation: 'Income-tax Act, 2025 (as amended by the Finance Act 2026) s.123',
    url: ITA_2025_PDF,
    status: 'verified',
    checked: '2026-08-23',
    where: 'src/engine/tax.ts',
  },
  {
    // docs/ARCHITECTURE.md: "Golden-tested; last verified 2026-07-20". The code
    // names the Act but pins no section for the slab table itself.
    id: 'tax-slabs',
    doc: 'Income-tax Act, 2025',
    section: 'FY 2026-27 rates',
    citation: 'Income-tax Act, 2025, FY 2026-27 rates',
    note: true,
    status: 'verified',
    checked: '2026-07-20',
    where: 'src/engine/tax.ts; status in docs/ARCHITECTURE.md',
  },
  {
    id: 'hra-rule-279',
    doc: 'Income-tax Rules, 2026',
    section: 'Rule 279',
    citation: 'Income-tax Rules, 2026 (G.S.R. 198(E)) Rule 279(1) and 279(1)(c)',
    url: IT_RULES_2026,
    status: 'verified',
    checked: '2026-09-27',
    where: 'src/engine/salary.ts, src/engine/city.ts',
  },
  {
    id: 'epf-wage-ceiling',
    doc: 'S.O. 5109(E)',
    section: '',
    citation: 'S.O. 5109(E), 17 Sep 2026, under s.2(89) of the Code on Social Security, 2020',
    url: 'https://egazette.gov.in/WriteReadData/2026/276299.pdf',
    status: 'verified',
    checked: '2026-09-27',
    where: 'src/engine/salary.ts',
  },
  {
    id: 'gratuity-accrual',
    doc: '',
    section: '',
    citation: '',
    note: true,
    status: 'convention',
    checked: '2026-08-23',
    where: 'src/engine/salary.ts; status in docs/ARCHITECTURE.md',
  },

  // ── Professional tax, state by state ─────────────────────────────────────
  {
    id: 'pt-KA',
    doc: 'Karnataka Act No. 33 of 2025',
    section: 'Schedule Sl. No. 1',
    citation:
      'Karnataka Tax on Profession, Trades, Callings and Employments (Amendment) Act, 2025 (Karnataka Act No. 33 of 2025), Schedule Sl. No. 1',
    url: 'https://dpal.karnataka.gov.in/uploads/media_to_upload1751017993.pdf',
    status: 'verified',
    checked: '2026-09-28',
    where: 'src/engine/professionalTax.ts',
  },
  {
    id: 'pt-PB',
    doc: 'Punjab State Development Tax Act, 2018',
    section: '',
    citation: 'Punjab State Development Tax Act, 2018',
    status: 'verified',
    checked: '2026-08-23',
    where: 'src/engine/professionalTax.ts',
  },
  {
    id: 'pt-TN',
    doc: 'Greater Chennai Corporation press release, 04.08.2026',
    section: '',
    citation: 'Greater Chennai Corporation, Revenue Dept., Press Release R.D. PT C.No/3555/2026 dated 04.08.2026, slab table S.No. 6',
    url: 'https://chennaicorporation.gov.in/gcc/pdf/PT_Press_Release.pdf',
    note: true,
    status: 'verified',
    checked: '2026-10-24',
    where: 'src/engine/professionalTax.ts',
  },
  {
    id: 'pt-OD',
    doc: 'Odisha Ordinance 02 of 2026',
    section: 's.2',
    citation:
      'Odisha State Tax on Professions, Trades, Callings and Employment (Repeal) Ordinance, 2026 (Ordinance 02 of 2026), Odisha Gazette Extraordinary No. 1496, 21 April 2026; in force from 1 April 2026',
    url: 'https://finance.odisha.gov.in/en/notification/tax-profession',
    status: 'verified',
    checked: '2026-11-28',
    where: 'src/engine/professionalTax.ts',
  },
  {
    id: 'pt-MP',
    doc: 'MP Vritti Kar Adhiniyam, 1995',
    section: 'Schedule',
    citation: 'Madhya Pradesh Vritti Kar Adhiniyam, 1995, Schedule as substituted by MP Act 20 of 2018 (w.e.f. 1 April 2018)',
    url: 'https://prsindia.org/files/bills_acts/acts_states/madhya-pradesh/1995/1995MP16.pdf',
    status: 'verified',
    checked: '2026-11-28',
    where: 'src/engine/professionalTax.ts',
  },
  {
    id: 'pt-BR',
    doc: 'Bihar Professions Tax Act, 2011',
    section: 'Schedule entry 3',
    citation: 'Bihar Tax on Professions, Trades, Callings and Employments Act, 2011, Schedule entry 3',
    url: 'https://indiankanoon.org/doc/89342742/',
    status: 'verified',
    checked: '2026-11-28',
    where: 'src/engine/professionalTax.ts',
  },
  {
    id: 'pt-SK',
    doc: 'Sikkim Professions Tax Act, 2006',
    section: 'Schedule entry 1(iv)',
    citation: 'Sikkim Tax on Professions, Trades, Callings and Employments Act, 2006 (Act 5 of 2006), Schedule entry 1(iv)',
    url: 'https://prsindia.org/files/bills_acts/acts_states/sikkim/2006/2006SK5.pdf',
    status: 'verified',
    checked: '2026-11-28',
    where: 'src/engine/professionalTax.ts',
  },
  {
    id: 'pt-TG',
    doc: 'Telangana Professions Tax Act, 1987',
    section: 'First Schedule 1(iii)',
    citation: 'Telangana Tax on Professions, Trades, Callings and Employments Act, 1987, First Schedule entry 1(iii)',
    url: 'https://www.tgct.gov.in/tgportal/AllActs/APPT/APPTSchedule.aspx',
    status: 'verified',
    checked: '2026-10-24',
    where: 'src/engine/professionalTax.ts',
  },
  {
    id: 'pt-AS',
    doc: 'Assam Professions Tax Act, 1947',
    section: 'Sl. No. 1(iv)',
    citation: 'Assam Taxation Dept., rate of tax on the Assam Professions, Trades, Callings and Employments Taxation Act, 1947, Sl. No. 1(iv)',
    url: 'https://tax.assam.gov.in/AssamTimsInfo/GST/FORMATS/PROFESSION_TAX-Schedule.pdf',
    status: 'verified',
    checked: '2026-10-24',
    where: 'src/engine/professionalTax.ts',
  },
  {
    id: 'pt-PY',
    doc: 'Puducherry Act No. 4 of 2017',
    section: 'Schedule-III',
    citation:
      'Puducherry Village and Commune Panchayats (Amendment) Act, 2017 (Act No. 4 of 2017), Schedule-III; Finance Dept. G.O.Ms. No. 24/F3/2017',
    url: 'https://finance.py.gov.in/sites/default/files/proftaxgo04jul17.pdf',
    status: 'verified',
    checked: '2026-10-24',
    where: 'src/engine/professionalTax.ts',
  },
  {
    id: 'pt-other',
    doc: '',
    section: '',
    citation: '',
    note: true,
    status: 'unchecked',
    checked: '2026-11-28',
    where: 'src/engine/professionalTax.ts',
  },

  // ── Gratuity ─────────────────────────────────────────────────────────────
  {
    id: 'gratuity-eligibility',
    doc: 'Code on Social Security, 2020',
    section: 's.53(1), s.54(B)(a)',
    citation:
      'Code on Social Security, 2020 (Act 36 of 2020) s.53(1), s.54(B)(a) and its Explanation, First Schedule item V; in force from 21 Nov 2025 (S.O. 5319(E))',
    url: SS_CODE,
    status: 'verified',
    checked: '2026-09-27',
    where: 'src/engine/gratuity.ts',
  },
  {
    id: 'gratuity-amount',
    doc: 'Code on Social Security, 2020',
    section: 's.53(2)',
    citation: 'Code on Social Security, 2020 (Act 36 of 2020) s.53(2) and Explanation 3',
    url: SS_CODE,
    status: 'verified',
    checked: '2026-09-27',
    where: 'src/engine/gratuity.ts',
  },
  {
    id: 'gratuity-four-years-plus',
    doc: 'Code on Social Security, 2020',
    section: 's.54(B)(a)',
    citation:
      'Code on Social Security, 2020 s.54(B)(a); TN Forest Plantation Corp v. R. Mathan (Madras HC, 2025); BSNL v. Tony K. John (Kerala HC DB, 2025); PNB v. UoI (Calcutta HC, 2026); BEML v. Appellate Authority (Karnataka HC, 2022)',
    url: 'https://indiankanoon.org/doc/186744730/',
    note: true,
    status: 'unsettled',
    checked: '2026-11-28',
    where: 'src/engine/gratuity.ts; docs/DECISIONS.md 2026-09-27',
  },

  {
    id: 'gratuity-wages',
    doc: 'Code on Social Security, 2020',
    section: 's.2(88)',
    citation:
      'Code on Social Security, 2020 s.2(88) and proviso; Ministry of Labour and Employment FAQs on Labour Codes, 30 Dec 2025, Q3, Q7; Additional FAQs, 16 Mar 2026, Q1, Q4, Q13',
    url: SS_CODE,
    note: true,
    status: 'verified',
    checked: '2026-11-28',
    where: 'src/engine/gratuity.ts',
  },

  {
    id: 'gratuity-cap',
    doc: 'Code on Social Security, 2020',
    section: 's.53(3)',
    citation:
      'Code on Social Security, 2020 s.53(3), s.164(2)(a); S.O. 1420(E), 29 March 2018; Ministry of Labour and Employment FAQs on Labour Codes, 30 Dec 2025, Q12',
    url: SS_CODE,
    note: true,
    status: 'verified',
    checked: '2026-11-28',
    where: 'src/engine/gratuity.ts',
  },


  // ── Leave, notice, F&F ───────────────────────────────────────────────────
  {
    id: 'leave-encashment-exempt',
    doc: 'Income-tax Act, 2025',
    section: 's.19(1) Sl. 14',
    citation:
      'Income-tax Act, 2025 s.19(1) Table Sl. No. 14 and s.536(2); CBDT Notification No. 31/2023, S.O. 2276(E), 24 May 2023; CIT v. D.P. Malhotra (Bombay HC, 28 March 1997)',
    url: ITA_2025_PDF,
    status: 'verified',
    checked: '2026-09-28',
    where: 'src/engine/leaveEncash.ts',
  },
  {
    id: 'leave-daily-rate',
    doc: '',
    section: '',
    citation: '',
    note: true,
    status: 'convention',
    checked: '2026-09-28',
    where: 'src/engine/leaveEncash.ts; src/tools/leave-encashment',
  },
  {
    id: 'notice-buyout-divisor',
    doc: '',
    section: '',
    citation: 'Code on Wages, 2019 s.20(2) proviso',
    note: true,
    status: 'convention',
    checked: '2026-10-24',
    where: 'src/engine/noticeBuyout.ts',
  },  {
    id: 'notice-pay-tax',
    doc: 'CBIC Circular 178/10/2022-GST',
    section: 'para 7.5',
    citation:
      'CBIC Circular 178/10/2022-GST, 3 Aug 2022, para 7.5; GE T&D India v. Dy. Commissioner (Madras HC, 7 Nov 2019); Nandinho Rebello v. DCIT (ITAT Ahmedabad, 18 Apr 2017); Income-tax Act, 2025 s.18(1)(b)(i)',
    url: 'https://cbic-gst.gov.in/pdf/cir-178-08-2022-cgst.pdf',
    note: true,
    status: 'verified',
    checked: '2026-11-28',
    where: 'src/engine/noticeBuyout.ts',
  },
  {
    id: 'leave-against-notice',
    doc: 'Adarsh Kalhia v. WAPCOS (Delhi HC)',
    section: 'para 15',
    citation: 'Adarsh Kalhia v. M/s WAPCOS Ltd, Delhi High Court, W.P.(C) 8328/2026, 31 Aug 2026, para 15',
    url: 'https://indiankanoon.org/doc/53365697/',
    note: true,
    status: 'verified',
    checked: '2026-12-19',
    where: 'src/engine/noticeBuyout.ts',
  },

  {
    id: 'wages-on-exit',
    doc: 'Code on Wages, 2019',
    section: 's.17(2)',
    citation: 'Code on Wages, 2019 (Act 29 of 2019) s.17(2), s.17(3), s.45(2), s.45(6)',
    url: WAGES_CODE,
    note: true,
    status: 'verified',
    checked: '2026-12-03',
    where: 'src/engine/noticeTracker.ts',
  },
  {
    id: 'gratuity-payment-time',
    doc: 'Code on Social Security, 2020',
    section: 's.56(3)',
    citation: 'Code on Social Security, 2020 (Act 36 of 2020) s.53(1), s.56(3), s.56(4), s.56(5)',
    url: SS_CODE,
    status: 'verified',
    checked: '2026-12-03',
    where: 'src/engine/noticeTracker.ts',
  },
  {
    id: 'unpaid-leave-divisor',
    doc: '',
    section: '',
    citation: 'Code on Wages, 2019 s.20(2), s.18(3)',
    url: 'https://www.labour.gov.in/static/uploads/2025/06/c328da14bbb15fc4ad571dc33e7a4ab3.pdf',
    note: true,
    status: 'convention',
    checked: '2026-10-24',
    where: 'src/engine/fnf.ts',
  },
  {
    // Layoff pay (2026-12-03), estimate mode when the person says they were laid off.
    id: 'retrenchment',
    doc: 'Industrial Relations Code, 2020',
    section: 's.70',
    citation: 'Industrial Relations Code, 2020 (Act 35 of 2020) s.70(a), s.70(b), s.2(d), s.2(zq), s.2(zr), s.66',
    url: IR_CODE,
    note: true,
    status: 'verified',
    checked: '2026-12-03',
    where: 'src/engine/retrenchment.ts',
  },
  {
    id: 'retrenchment-day',
    doc: '',
    section: '',
    citation: 'Industrial Relations Code, 2020 s.70(b)',
    note: true,
    status: 'convention',
    checked: '2026-12-03',
    where: 'src/engine/retrenchment.ts',
  },
  {
    // Estimate mode only (2026-11-28): the last month's pay without a sheet.
    // No document applies, so no citation; the note says so.
    id: 'final-month-salary',
    doc: '',
    section: '',
    citation: '',
    note: true,
    status: 'convention',
    checked: '2026-11-28',
    where: 'src/engine/fnf.ts',
  },
  {
    id: 'last-working-day',
    doc: '',
    section: '',
    citation: 'General Clauses Act, 1897 s.9; Haru Das Gupta v. State of West Bengal, AIR 1972 SC 1293',
    note: true,
    status: 'convention',
    checked: '2026-10-24',
    where: 'src/engine/dates.ts',
  },

  // ── Bonus, ESOP, Form 16, PF, declarations ───────────────────────────────
  {
    id: 'clawback-gross',
    doc: '',
    section: '',
    citation: 'Income-tax Act, 2025 s.18(1)(b)(i)',
    note: true,
    status: 'convention',
    checked: '2026-10-24',
    where: 'src/engine/clawback.ts',
  },
  {
    id: 'clawback-later-year',
    doc: 'Income-tax Act, 2025',
    section: 's.392(5)(c), s.15',
    citation:
      'Income-tax Act, 2025 s.392(5)(c), s.15; Shriram Bagavathyappan v. DCIT (ITAT Delhi, ITA 4815/Del/2025, 24 Feb 2026); Vinod Kumar Goenka v. DCIT (ITAT Mumbai, ITA 5189/Mum/2026, 28 Sep 2026)',
    url: 'https://indiankanoon.org/doc/139400013/',
    note: true,
    status: 'verified',
    checked: '2026-11-28',
    where: 'src/engine/clawback.ts',
  },

  {
    id: 'esop-perquisite',
    doc: 'Income-tax Act, 2025',
    section: 's.17(1)(d), s.17(4)(h)',
    citation: 'Income-tax Act, 2025 (as amended by the Finance Act 2026) s.17(1)(d), s.17(4)(h), s.289(3)',
    url: ITA_2025_PDF,
    note: true,
    status: 'verified',
    checked: '2026-11-28',
    where: 'src/engine/esop.ts',
  },

  {
    id: 'esop-fmv-rule-15',
    doc: 'Income-tax Rules, 2026',
    section: 'Rule 15',
    citation: 'Income-tax Rules, 2026 (G.S.R. 198(E)) Rule 15',
    url: IT_RULES_2026,
    status: 'verified',
    checked: '2026-09-27',
    where: 'src/engine/esop.ts',
  },
  {
    id: 'form16-combined',
    doc: 'Income-tax Act, 2025',
    section: 's.19(1) Sl. 2, s.15(2)',
    citation: 'Income-tax Act, 2025 (as amended by the Finance Act 2026) s.19(1) Table Sl. No. 2, s.15(2)',
    url: ITA_2025_PDF,
    note: true,
    status: 'verified',
    checked: '2026-11-28',
    where: 'src/engine/form16.ts',
  },

  {
    id: 'advance-tax-interest',
    doc: 'Income-tax Act, 2025',
    section: 's.404, s.424, s.425',
    citation: 'Income-tax Act, 2025 (as amended by the Finance Act 2026) s.403(3), s.404, s.405, s.424, s.425',
    url: ITA_2025_PDF,
    note: true,
    status: 'verified',
    checked: '2026-11-28',
    where: 'src/engine/form16.ts',
  },

  {
    id: 'epf-five-years',
    doc: 'Income-tax Act, 2025',
    section: 'Sch. XI Pt A para 8',
    citation: 'Income-tax Act, 2025 (No. 30 of 2025) as enacted, Schedule XI Part A paras 8, 9, 10',
    url: ITA_2025_ICAI,
    note: true,
    status: 'verified',
    checked: '2026-10-24',
    where: 'src/engine/epf.ts',
  },
  {
    id: 'epf-tds',
    doc: 'Income-tax Act, 2025',
    section: 's.392(7), s.397(2)(b)(i)',
    citation: 'Income-tax Act, 2025 (No. 30 of 2025) as enacted, s.392(7), s.397(2)(b)(i)',
    url: ITA_2025_ICAI,
    note: true,
    status: 'verified',
    checked: '2026-10-24',
    where: 'src/engine/epf.ts',
  },
  {
    id: 'epf-interest-after-exit',
    doc: 'Income-tax Act, 2025',
    section: 'Sch. XI Pt A para 2(g)',
    citation:
      'Income-tax Act, 2025 Schedule XI Part A para 2(g), para 8(1); ACIT v. Dilip Ranjrekar (ITAT Bangalore, ITA 858/Bang/2016, 10 Nov 2017); Anurag Singh v. ACIT (ITAT Lucknow, ITA 35/LKW/2014, 27 Nov 2014)',
    url: 'https://indiankanoon.org/doc/187041301/',
    note: true,
    status: 'verified',
    checked: '2026-11-28',
    where: 'src/engine/epf.ts',
  },
  {
    id: 'epf-claim-settlement',
    doc: 'EPF Scheme, 1952',
    section: 'para 72',
    citation: 'Employees’ Provident Funds Scheme, 1952, para 72 (claim settlement sub-paragraph), EPFO web copy updated 1 Dec 2026',
    url: 'https://www.epfo.gov.in/employees-provident-funds-scheme/',
    note: true,
    status: 'verified',
    checked: '2026-12-03',
    where: 'src/engine/joining.ts',
  },
  {
    id: 'form-122',
    doc: 'Income-tax Rules, 2026',
    section: 'Rule 204(1), Form No. 122',
    citation: 'Income-tax Rules, 2026 (G.S.R. 198(E)) Rule 204(1) and Form No. 122, under s.392(4)(a) of the Income-tax Act, 2025',
    url: IT_RULES_2026,
    status: 'verified',
    checked: '2026-11-28',
    where: 'src/engine/taxDeclaration.ts',
  },

  {
    id: 'declaration-rule-205',
    doc: 'Income-tax Rules, 2026',
    section: 'Rule 205',
    citation: 'Income-tax Rules, 2026 (G.S.R. 198(E)) Rule 205 / Form No. 124, under s.392(5)(b) of the Income-tax Act, 2025',
    url: IT_RULES_2026,
    status: 'verified',
    checked: '2026-09-27',
    where: 'src/engine/taxDeclaration.ts',
  },
]

const BY_ID = new Map(SOURCES.map((s) => [s.id, s]))

export function sourceById(id: string): SourceEntry | undefined {
  return BY_ID.get(id)
}

/** The rules every tool built on the Decoder's tax engine stands on. */
const TAX = ['ita-salary-deductions', 'ita-deduction-cap', 'ita-rebate', 'ita-new-regime', 'tax-slabs'] as const
const OFFER = [...TAX, 'hra-rule-279', 'epf-wage-ceiling', 'gratuity-accrual'] as const
const GRATUITY = ['gratuity-eligibility', 'gratuity-four-years-plus', 'gratuity-amount', 'gratuity-wages', 'gratuity-cap'] as const

/**
 * The receipt each tool shows under its verdict. Every tool marked
 * `statutory: true` in `src/data/tools.ts` must be here (a test checks it).
 * Professional tax is added per state at render time: `ptSourceId`.
 */
export const TOOL_SOURCES = {
  decoder: OFFER,
  'offer-comparison': OFFER,
  'real-hike': OFFER,
  'variable-reality': OFFER,
  'bonus-clawback': [...TAX, 'clawback-gross', 'clawback-later-year'],
  'esop-reality': ['esop-perquisite', 'esop-fmv-rule-15', ...TAX],
  relocation: ['hra-rule-279', ...TAX],
  gratuity: GRATUITY,
  'leave-encashment': ['leave-encashment-exempt', 'leave-daily-rate'],
  // Both modes' rules (FNF_MODE_SOURCES below), so /sources/ names the tool under each.
  'fnf-checker': [
    ...GRATUITY,
    'leave-encashment-exempt',
    'notice-buyout-divisor',
    'unpaid-leave-divisor',
    'final-month-salary',
    'leave-daily-rate',
    'wages-on-exit',
    'gratuity-payment-time',
    'retrenchment',
    'retrenchment-day',
  ],
  'form16-shock': [...TAX, 'form16-combined', 'advance-tax-interest', 'form-122'],
  'epf-transfer': ['epf-five-years', 'epf-tds', 'epf-interest-after-exit'],
  'joining-checklist': ['epf-claim-settlement'],
  'tax-declaration': [...TAX, 'hra-rule-279', 'declaration-rule-205', 'form-122'],
  // Not statutory tools, but each prints a date that rests on a convention.
  'resignation-letter': ['last-working-day'],
  'notice-tracker': ['last-working-day', 'wages-on-exit', 'gratuity-payment-time'],
  'notice-buyout': ['notice-buyout-divisor', 'notice-pay-tax', 'leave-against-notice'],
} as const satisfies Record<string, readonly string[]>

/**
 * The F&F checker's receipt in each of its two modes (2026-11-28). Checking
 * HR's sheet keeps the rules it always showed. Estimating without a sheet
 * shows the rules its lines use: gratuity, the final-month convention, the
 * leave daily rate and the unpaid-leave divisor. Its leave line is gross only,
 * so the tax exemption is not named there.
 */
export const FNF_MODE_SOURCES = {
  checker: [...GRATUITY, 'leave-encashment-exempt', 'notice-buyout-divisor', 'unpaid-leave-divisor'],
  estimate: [...GRATUITY, 'final-month-salary', 'leave-daily-rate', 'unpaid-leave-divisor', 'wages-on-exit', 'gratuity-payment-time'],
} as const satisfies Record<string, readonly string[]>

/** Added to the estimate's receipt only when the person says they were laid off. */
export const FNF_LAYOFF_SOURCES = ['retrenchment', 'retrenchment-day'] as const

/**
 * Rules a tool adds to its receipt at render time, so they are not in its
 * `TOOL_SOURCES` row. The Sources page lists these under "Used in" too, and a
 * test reads each tool's file to keep the lists true (TR2-11). `home` is the
 * plan on the home page.
 */
export const RENDER_TIME_SOURCES = {
  /** Every tool that appends `ptSourceId(state)`. */
  pt: [
    'decoder',
    'offer-comparison',
    'real-hike',
    'variable-reality',
    'bonus-clawback',
    'esop-reality',
    'relocation',
    'form16-shock',
    'tax-declaration',
  ],
  /** Where the last-working-day convention is added because a date shown rests on it. */
  'last-working-day': ['home', 'gratuity', 'fnf-checker', 'notice-buyout'],
} as const satisfies Record<string, readonly string[]>

/**
 * An offer-engine receipt as the answer used it: `gratuity-accrual` names the
 * 4.81% gratuity-inside-CTC convention, which no figure uses when no offer
 * counts gratuity inside its CTC (TR2-12).
 */
export function offerSources(ids: readonly string[], gratuityInCtc: boolean): readonly string[] {
  return gratuityInCtc ? ids : ids.filter((id) => id !== 'gratuity-accrual')
}

/** The professional-tax entry for a state: its own when verified, otherwise the open one. */
export function ptSourceId(state: StateCode): string {
  return BY_ID.has(`pt-${state}`) ? `pt-${state}` : 'pt-other'
}

/** Oldest and newest `checked` dates among verified entries: the footer chip. */
export function verifiedRange(): { from: string; to: string } {
  const dates = SOURCES.filter((s) => s.status === 'verified')
    .map((s) => s.checked)
    .sort()
  return { from: dates[0]!, to: dates[dates.length - 1]! }
}

/**
 * Corrections, newest first: numbers and citations the site once showed wrong,
 * and when they were fixed. Each comes from a `docs/DECISIONS.md` entry or a
 * dated commit; the text is `corrections.<id>` in the dictionaries.
 */
export const CORRECTIONS: readonly { id: string; date: string }[] = [
  { id: 'pt-od-br-sk', date: '2026-11-28' },
  { id: 'form-12b', date: '2026-11-28' },
  { id: 'advance-tax-interest', date: '2026-11-28' },
  { id: 'pt-tn-od', date: '2026-10-24' },
  { id: 'pt-as-py', date: '2026-10-24' },
  { id: 'form16-interest', date: '2026-10-24' },
  { id: 'sicpa', date: '2026-10-24' },
  { id: 'hra-city', date: '2026-10-24' },
  { id: 'leave-resignation', date: '2026-09-28' },
  { id: 'pt-ka', date: '2026-09-28' },
  { id: 'gratuity-code', date: '2026-09-27' },
  { id: 'gratuity-working-days', date: '2026-09-27' },
  { id: 'hra-eight-cities', date: '2026-09-27' },
  { id: 'epf-ceiling', date: '2026-09-27' },
  { id: 'rebate-156', date: '2026-08-23' },
]

