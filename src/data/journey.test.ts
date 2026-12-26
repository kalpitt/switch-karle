import { describe, expect, it } from 'vitest'
import { TOOLS } from './tools'
import { nextFor } from './journey'

const slugs = TOOLS.map((tool) => tool.slug)

describe('one next thing', () => {
  it('gives every tool a next step (add a new tool to NEXT_STEP)', () => {
    expect(slugs.filter((slug) => nextFor(slug) === undefined)).toEqual([])
  })
})
