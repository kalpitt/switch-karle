import { describe, expect, it } from 'vitest'
import { joinRuns } from './resumeFile'

const run = (str: string, x: number, y: number, width: number, size = 10) => ({ str, x, y, width, size })

describe('joinRuns', () => {
  it('puts back a space pdf.js left out between two runs on one line', () => {
    expect(joinRuns([run('Built', 0, 100, 22), run('12 dashboards', 25, 100, 60)])).toBe('Built 12 dashboards')
  })

  it('adds no space inside a word split across runs', () => {
    expect(joinRuns([run('Dash', 0, 100, 20), run('boards', 20.5, 100, 30)])).toBe('Dashboards')
  })

  it('ignores a false end of line and splits a name placed far to the right', () => {
    // What pdf.js gave for a real two-sided header and a bold rupee figure.
    expect(
      joinRuns([
        run('Flat 4B, Kolkata 700091', 29, 736, 174, 8),
        run(' ', 204, 736, 316, 0),
        run('NEHA VERMA', 441, 743, 140, 20),
        run('worth', 180, 662, 30, 8),
        run('', 214, 662, 0, 0),
        run('₹', 214, 662, 4, 9),
        run('12 crore', 218, 662, 33, 8),
      ]),
    ).toBe('Flat 4B, Kolkata 700091\nNEHA VERMA\nworth ₹12 crore')
  })

  it('starts a new line when the run moves down without an end-of-line mark', () => {
    expect(joinRuns([run('Skills', 0, 100, 30), run('SQL, Excel', 0, 86, 50)])).toBe('Skills\nSQL, Excel')
  })
})
