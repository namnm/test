import { describe, expect, it } from 'vitest'

import { chainDef } from '#/graphql/chain-def'

describe('chainDef', () => {
  it('turns an object def into a brace block (no field)', () => {
    const defs: string[] = []
    chainDef(defs, 'input', 'Pagination', '', {
      limit: 'Int',
      offset: 'Int',
    })
    expect(defs).toEqual(['input Pagination {offset: Int\nlimit: Int}'])
  })

  it('turns an array def into a brace block', () => {
    const defs: string[] = []
    chainDef(defs, 'type', 'Case', '', ['title: String!', 'resolved: Boolean!'])
    expect(defs).toEqual(['type Case {title: String!\nresolved: Boolean!}'])
  })

  it('prefixes a bare type name with a colon', () => {
    const defs: string[] = []
    chainDef(defs, 'scalar', 'Json', '', 'Json')
    // "Json" here is a value with no colon, so it becomes `: Json`
    expect(defs).toEqual(['scalar Json : Json'])
  })

  it('appends ": Null" to an arg-only def ending in ")"', () => {
    const defs: string[] = []
    chainDef(defs, 'type', 'Mutation', 'deleteCase', '(id: ID!)')
    expect(defs).toEqual(['type Mutation {deleteCase(id: ID!): Null}'])
  })

  it('wraps a field def with an explicit return type', () => {
    const defs: string[] = []
    chainDef(
      defs,
      'type',
      'Mutation',
      'createCase',
      '(data: CreateCase!): Case!',
    )
    expect(defs).toEqual([
      'type Mutation {createCase(data: CreateCase!): Case!}',
    ])
  })

  it('defaults an empty field def to ": Null"', () => {
    const defs: string[] = []
    chainDef(defs, 'type', 'Query', 'countCase', undefined)
    expect(defs).toEqual(['type Query {countCase: Null}'])
  })

  it('throws when a field is given an object def', () => {
    const defs: string[] = []
    expect(() =>
      chainDef(defs, 'type', 'Query', 'searchCase', {
        limit: 'Int',
      }),
    ).toThrow('type.searchCase def should be string')
  })
})
