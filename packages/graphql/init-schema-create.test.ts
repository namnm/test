import { graphql } from 'graphql'
import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'
import type { Model } from '#/db/model'
import { GraphqlSchemaBuilder } from '#/graphql'

describe('initSchemaCreate', () => {
  let db: Db
  let Case: Model

  beforeEach(async () => {
    db = createNodejsDb('sqlite::memory:')
    Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
      resolved: {
        type: 'BOOLEAN',
        defaultValue: false,
      },
    })
    db.prepareAssociations()
    await db.sync()
  })

  const buildSchema = () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.initSchema(Case)
    // a mutation-only schema has no Query root type, which graphql-js
    // requires to exist even if nothing ever queries it
    sb.addSchema('query', 'ping').def(': Boolean')
    sb.initSchemaCreate(Case).res(async (parent, args) => {
      const c = await Case.xCreate(args.data)
      return c.id
    })
    return sb.build()
  }

  it('generates a CreateCase input excluding id/createdAt', async () => {
    const { schema } = buildSchema()
    const input = schema.getType('CreateCase') as any
    const fields = Object.keys(input.getFields())
    expect(fields).toEqual(['title', 'resolved'])
  })

  it('creates a record and returns the full model via the mutation', async () => {
    const { schema, rootValue } = buildSchema()
    const result = await graphql({
      schema,
      rootValue,
      source: `mutation($title: String!) {
        createCase(data: { title: $title }) { id title resolved }
      }`,
      variableValues: {
        title: 'The Cortexiphan Anomaly',
      },
    })
    expect(result.errors).toBeUndefined()
    expect(result.data?.createCase).toMatchObject({
      title: 'The Cortexiphan Anomaly',
      resolved: false,
    })
    expect((result.data?.createCase as any).id).toBeTypeOf('string')
  })

  it('respects a custom mutation name', async () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.initSchema(Case)
    sb.addSchema('query', 'ping').def(': Boolean')
    sb.initSchemaCreate(Case, {
      name: 'openCase',
    } as any).res(async (parent, args) => (await Case.xCreate(args.data)).id)
    const { schema, rootValue } = sb.build()

    const result = await graphql({
      schema,
      rootValue,
      source:
        'mutation { openCase(data: { title: "The Amber Protocol" }) { id } }',
    })
    expect(result.errors).toBeUndefined()
    expect((result.data?.openCase as any).id).toBeTypeOf('string')
  })
})
