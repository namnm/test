import { describe, expect, it } from 'vitest'

import { jsonSafe } from '#/utils/json-safe'

describe('jsonSafe', () => {
  it('stringifies plain objects like JSON.stringify', () => {
    const character = {
      name: 'Walter Bishop',
      affiliation: 'Fringe Division',
    }
    // eslint-disable-next-line custom/no-json-stringify -- comparing jsonSafe against the native behavior it's meant to match
    expect(jsonSafe(character)).toBe(JSON.stringify(character))
  })

  it('does not throw on circular references', () => {
    const character: any = {
      name: 'Peter Bishop',
    }
    character.self = character
    expect(() => jsonSafe(character)).not.toThrow()
    expect(jsonSafe(character)).toContain('"name":"Peter Bishop"')
  })
})
