import { describe, expect, it } from 'vitest'

import { qsStableStringify } from '#/utils/qs-stable-stringify'

describe('qsStableStringify', () => {
  it('stringifies an object as a query string', () => {
    expect(
      qsStableStringify({
        name: 'Olivia',
        division: 'Fringe',
      }),
    ).toBe('division=Fringe&name=Olivia')
  })

  it('produces the same output regardless of key order', () => {
    const s1 = qsStableStringify({
      universe: 'Prime',
      name: 'Olivia',
      division: 'Fringe',
    })
    const s2 = qsStableStringify({
      division: 'Fringe',
      universe: 'Prime',
      name: 'Olivia',
    })
    expect(s1).toBe(s2)
    expect(s1).toBe('division=Fringe&name=Olivia&universe=Prime')
  })

  it('accepts extra options, overriding sort is ignored', () => {
    expect(
      qsStableStringify(
        {
          universe: 'Prime',
          name: 'Olivia',
        },
        {
          delimiter: ' ',
        },
      ),
    ).toBe('name=Olivia universe=Prime')
  })
})
