import { graphql, GraphQLSchema } from 'graphql'
import { describe, expect, it } from 'vitest'

import { build } from '#/graphql/build'

describe('build', () => {
  it('merges typedefs/resolvers into an executable schema', async () => {
    const { schema, rootValue } = build(
      ['type Query {leadAgent: String}'],
      [],
      [
        {
          Query: {
            leadAgent: () => 'Olivia Dunham',
          },
        },
      ],
    )
    expect(schema).toBeInstanceOf(GraphQLSchema)

    const result = await graphql({
      schema,
      rootValue,
      source: 'query { leadAgent }',
    })
    expect(result.errors).toBeUndefined()
    expect(result.data).toEqual({
      leadAgent: 'Olivia Dunham',
    })
  })

  it('merges multiple typeDefs fragments for the same type', async () => {
    const { schema, rootValue } = build(
      ['type Query {agent: String}', 'type Query {scientist: String}'],
      [],
      [
        {
          Query: {
            agent: () => 'Olivia Dunham',
            scientist: () => 'Walter Bishop',
          },
        },
      ],
    )
    const result = await graphql({
      schema,
      rootValue,
      source: 'query { agent scientist }',
    })
    expect(result.errors).toBeUndefined()
    expect(result.data).toEqual({
      agent: 'Olivia Dunham',
      scientist: 'Walter Bishop',
    })
  })
})
