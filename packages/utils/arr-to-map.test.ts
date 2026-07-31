import { describe, expect, it } from 'vitest'

import { arrToMap } from '#/utils/arr-to-map'

describe('arrToMap', () => {
  it('maps each item to true by default', () => {
    const people = ['Olivia Dunham', 'Peter Bishop', 'Walter Bishop']
    expect(arrToMap(people)).toEqual({
      'Olivia Dunham': true,
      'Peter Bishop': true,
      'Walter Bishop': true,
    })
  })

  it('maps using a key selector string', () => {
    const people = [
      {
        id: '1',
        name: 'Olivia Dunham',
      },
      {
        id: '2',
        name: 'Peter Bishop',
      },
    ]
    expect(arrToMap(people, 'id')).toEqual({
      '1': true,
      '2': true,
    })
  })

  it('maps using a key selector function', () => {
    const numeres = [1, 2, 3]
    expect(arrToMap(numeres, n => n * 2)).toEqual({
      '2': true,
      '4': true,
      '6': true,
    })
  })

  it('maps using a value selector string', () => {
    const people = [
      {
        id: '1',
        name: 'Olivia Dunham',
      },
      {
        id: '2',
        name: 'Peter Bishop',
      },
    ]
    expect(arrToMap(people, 'id', 'name')).toEqual({
      '1': 'Olivia Dunham',
      '2': 'Peter Bishop',
    })
  })

  it('maps using a value selector function', () => {
    const people = [
      {
        id: '1',
        name: 'olivia dunham',
      },
      {
        id: '2',
        name: 'peter bishop',
      },
    ]
    expect(arrToMap(people, 'id', item => item.name.toUpperCase())).toEqual({
      '1': 'OLIVIA DUNHAM',
      '2': 'PETER BISHOP',
    })
  })

  it('returns an empty object for an empty array', () => {
    expect(arrToMap([])).toEqual({})
  })
})
