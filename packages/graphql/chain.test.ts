import { describe, expect, it } from 'vitest'

import { createChain } from '#/graphql/chain'

describe('createChain', () => {
  it('remaps a "query" chain onto the Query type, keyed by field', () => {
    const defs: string[] = []
    const jms: any[] = []
    const res: any[] = []

    const chain = createChain(defs, jms, res, 'query', 'searchCase')
    const afterDef = chain.def('(filter: CaseFilter): [Case!]!')

    expect(defs).toEqual([
      'type Query {searchCase(filter: CaseFilter): [Case!]!}',
    ])
    expect(afterDef).not.toHaveProperty('def')
    expect(afterDef.jm).toBeTypeOf('function')
    expect(afterDef.res).toBeTypeOf('function')
  })

  it('remaps a "mutation" chain onto the Mutation type, keyed by field', () => {
    const defs: string[] = []
    const chain = createChain(defs, [], [], 'mutation', 'createCase')
    chain.def('(data: CreateCase!): Case!')
    expect(defs).toEqual([
      'type Mutation {createCase(data: CreateCase!): Case!}',
    ])
  })

  it('does not remap plain type/scalar/input/enum kinds', () => {
    const defs: string[] = []
    const chain = createChain(defs, [], [], 'type', 'Case')
    chain.def({
      title: 'String!',
    })
    expect(defs).toEqual(['type Case {title: String!}'])
  })

  it('.jm() records the joinMonster option for the field', () => {
    const jms: any[] = []
    const chain = createChain([], jms, [], 'query', 'searchCase')
    const afterJm = chain.def('(): [Case!]!').jm({
      sqlTable: 'Case',
    })
    expect(jms).toEqual([
      {
        Query: {
          fields: {
            searchCase: {
              extensions: {
                joinMonster: {
                  sqlTable: 'Case',
                },
              },
            },
          },
        },
      },
    ])
    expect(afterJm).not.toHaveProperty('def')
    expect(afterJm.jm).toBeTypeOf('function')
    expect(afterJm.res).toBeTypeOf('function')
  })

  it('.res() records the resolver keyed by name.field', () => {
    const res: any[] = []
    const fn = () => 'The Cortexiphan Anomaly'
    createChain([], [], res, 'query', 'searchCase')
      .def('(): [Case!]!')
      .res(fn as any)
    expect(res).toEqual([
      {
        Query: {
          searchCase: fn,
        },
      },
    ])
  })

  it('.type() records a type value the same way as .res()', () => {
    const res: any[] = []
    const scalarType = {
      name: 'Json',
    }
    createChain([], [], res, 'scalar', 'Json')
      .def()
      .type(scalarType as any)
    expect(res).toEqual([
      {
        Json: scalarType,
      },
    ])
  })
})
