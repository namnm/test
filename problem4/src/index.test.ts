import { describe, expect, it } from 'vitest'

import { sum_to_n_a, sum_to_n_b, sum_to_n_c } from '.'

const fns = {
  sum_to_n_a,
  sum_to_n_b,
  sum_to_n_c,
}

describe.each(Object.entries(fns))('%s', (name, fn) => {
  it('returns 1 for n = 1', () => {
    expect(fn(1)).toBe(1)
  })

  it('returns 3 for n = 2', () => {
    expect(fn(2)).toBe(3)
  })

  it('returns 6 for n = 3', () => {
    expect(fn(3)).toBe(6)
  })

  it('returns 55 for n = 10', () => {
    expect(fn(10)).toBe(55)
  })

  it('returns 5050 for n = 100', () => {
    expect(fn(100)).toBe(5050)
  })

  it('throws when n is 0', () => {
    expect(() => fn(0)).toThrow('Must be greater than 0')
  })

  it('throws when n is negative', () => {
    expect(() => fn(-5)).toThrow('Must be greater than 0')
  })

  it('throws when n is not an integer', () => {
    expect(() => fn(1.5)).toThrow('Must be an integer')
  })
})

describe('consistency across implementations', () => {
  it('all implementations agree for n = 1..100', () => {
    for (let n = 1; n <= 100; n++) {
      const results = Object.values(fns).map(fn => fn(n))
      expect(new Set(results).size).toBe(1)
    }
  })
})
