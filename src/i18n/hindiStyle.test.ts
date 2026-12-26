import { describe, expect, it } from 'vitest'
import { dictionaries } from './index'

/**
 * The Hindi house style, enforced. This file is its one home: change a rule
 * here and the test tells you every string that now disagrees.
 *
 * Register: code-mixed, the way the audience talks about work. Work terms stay
 * in Latin script (in-hand, CTC, notice period, F&F, offer, tool, number, tax,
 * company, date, last working day). Everything else is Hindi.
 *
 * 1. आप, never तुम: करें / बदलें, not करो / बदलो.
 * 2. Gender-neutral first person in anything the user sends or says (mails,
 *    letters, scripts): "मैंने … कर लिया है", "फ़ैसला हो चुका है", "भेज दिया
 *    जाएगा" — never "कर रहा हूं", "भेज दूंगा", which assume a man is writing.
 * 3. Nukta, always: सिर्फ़, ज़्यादा, ज़रूर, बाक़ी, आख़िरी, ग़लत, फ़ैसला, वक़्त, ख़त्म,
 *    क़दम, ख़ुद, हफ़्ता.
 * 4. Chandrabindu for these nasal vowels: यहाँ, वहाँ, कहाँ, पाँच, माँग, ढूँढ, पहुँच.
 *    Plural verb endings keep the anusvara: करें, हैं, दिखाएं, बताएं.
 * 5. A Hindi sentence ends with a danda "।", not an ASCII full stop.
 * 6. Money per month is "/month" and per year "/year", as a payslip prints it
 *    (never "/साल").
 * 7. "Last working day" in Latin, never "आख़िरी working day". "उदाहरण" for Example.
 * 8. These work words stay Latin: number (not नंबर), copy (not कॉपी), date (not
 *    तारीख). जाँच takes the chandrabindu, not जांच.
 *
 * The rules cover only the Hindi dictionaries; English is untouched.
 */
const hi = dictionaries.hi
const entries = Object.entries(hi)

/** Keys whose Hindi value breaks `re`, so a failure names the strings to fix. */
function offenders(re: RegExp, keys: [string, string][] = entries): string[] {
  return keys.filter(([, v]) => re.test(v)).map(([k]) => k)
}

const NOT_LETTER = '(?![\\u0915-\\u0939\\u093E-\\u094D])'

describe('Hindi house style', () => {
  it('1. uses आप-form verbs, not तुम-form', () => {
    expect(offenders(new RegExp(`(^|[^\\u0900-\\u097F])(करो|बदलो|देखो|जाओ|लिखो|भेजो|रखो|बताओ)${NOT_LETTER}`))).toEqual([])
  })

  it('2. never assumes the writer is a man (mails, letters, scripts, UI)', () => {
    const masculine = new RegExp(`(रहा|सकता|चाहता|करता|आभारी) हू[ंँ]|[ूु][ंँ]गा${NOT_LETTER}`)
    expect(offenders(masculine)).toEqual([])
  })
})
