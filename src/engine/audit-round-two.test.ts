import { describe, expect, it } from 'vitest'
import { decodeOffer } from './salary'
import { DEFAULT_OFFER } from '../data/defaults'

describe('an empty CTC field does not produce a negative in-hand', () => {
  // Professional tax was subtracted whether or not there was salary to tax, so
  // clearing the CTC field in the Decoder showed "-₹200/month in hand".
  it('zero CTC gives zero in hand, not minus the professional tax', () => {
    expect(decodeOffer({ ...DEFAULT_OFFER, ctcAnnual: 0, variableAnnual: 0 }).inHandMonthly).toBe(0)
  })
})
