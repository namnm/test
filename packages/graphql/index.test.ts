import { graphql as executeGraphql, GraphQLSchema } from 'graphql'
import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb, Op } from '#/db'
import type { Db } from '#/db/db'
import * as graphqlPackage from '#/graphql'
import { GraphqlSchemaBuilder } from '#/graphql'

describe('GraphqlSchemaBuilder', () => {
  let db: Db

  beforeEach(() => {
    db = createNodejsDb('sqlite::memory:')
  })

  it('registers the built-in scalars on construction', () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.addSchema('query', 'ping').def(': Boolean')
    const { schema } = sb.build()
    expect(schema.getType('Null')).toBeDefined()
    expect(schema.getType('Pagination')).toBeDefined()
  })

  it('re-exports the graphql package', () => {
    expect(graphqlPackage.GraphQLSchema).toBeDefined()
    expect(graphqlPackage.graphql).toBeTypeOf('function')
  })

  it('resolver() wires a nested resolver used by build()', async () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.addSchema('query', 'leadAgent').def(': String!')
    sb.resolver('Query.leadAgent', () => 'Olivia Dunham')
    const { schema, rootValue } = sb.build()

    const result = await executeGraphql({
      schema,
      rootValue,
      source: 'query { leadAgent }',
    })
    expect(result.errors).toBeUndefined()
    expect(result.data).toEqual({
      leadAgent: 'Olivia Dunham',
    })
  })

  it('addSchema() chains into the same builder used elsewhere', () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.addSchema('type', 'Case').def({
      title: 'String!',
    })
    sb.addSchema('query', 'ping').def(': Boolean')
    const { schema } = sb.build()
    expect(schema).toBeInstanceOf(GraphQLSchema)
    expect(schema.getType('Case')).toBeDefined()
  })

  it('jmWhereById resolves the id from ctx or args', () => {
    db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
    })
    db.prepareAssociations()
    const sb = new GraphqlSchemaBuilder(db)

    expect(
      sb.jmWhereById('Case', {
        id: '1',
      }),
    ).toContain("= '1'")
    expect(
      sb.jmWhereById('Case', {}, {
        id: '2',
      } as any),
    ).toContain("= '2'")
  })

  it('jmWhereById throws when no id is available', () => {
    const sb = new GraphqlSchemaBuilder(db)
    expect(() => sb.jmWhereById('Case', {})).toThrow('Empty id in jmWhereById')
  })

  it('parseFilter() delegates to the standalone parseFilter helper', () => {
    const Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
    })
    db.prepareAssociations()
    const sb = new GraphqlSchemaBuilder(db)
    expect(
      sb.parseFilter(Case, {
        title: 'The Cortexiphan Anomaly',
      }),
    ).toEqual({
      title: {
        [Op.eq]: 'The Cortexiphan Anomaly',
      },
    })
  })
})
