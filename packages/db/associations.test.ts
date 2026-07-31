import { describe, expect, it } from 'vitest'

import { associationTypes } from '#/db/associations'

describe('associationTypes', () => {
  it('lists all four association kinds', () => {
    expect(associationTypes).toEqual([
      'belongsTo',
      'hasOne',
      'hasMany',
      'belongsToMany',
    ])
  })
})
