import { describe, expect, it } from 'vitest'
import { HRA_METRO_CITY_STATE, isHraMetro } from './city'

describe('HRA metro cities (Rule 279(1)(c), Income-tax Rules, 2026)', () => {
  it('lists exactly the eight cities', () => {
    expect(Object.keys(HRA_METRO_CITY_STATE).sort()).toEqual(
      ['ahmedabad', 'bengaluru', 'chennai', 'delhi', 'hyderabad', 'kolkata', 'mumbai', 'pune'],
    )
  })

  it('a city counts only inside its own state', () => {
    expect(isHraMetro('MH', 'pune')).toBe(true)
    expect(isHraMetro('MH', 'other')).toBe(false)
    expect(isHraMetro('KA', 'mumbai')).toBe(false)
    expect(isHraMetro('KA', undefined)).toBe(false)
  })
})
