import { graphql } from 'graphql'
import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'
import type { Model } from '#/db/model'
import { GraphqlSchemaBuilder } from '#/graphql'

describe('initSchemaUpdate', () => {
  let db: Db
  let Case: Model
  let anomalyId: string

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
    anomalyId = (
      await Case.xCreate({
        title: 'The Cortexiphan Anomaly',
        resolved: false,
      } as any)
    ).id
  })

  const buildSchema = () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.initSchema(Case)
    // a mutation-only schema has no Query root type, which graphql-js
    // requires to exist even if nothing ever queries it
    sb.addSchema('query', 'ping').def(': Boolean')
    sb.initSchemaUpdate(Case).res(async (parent, args) => {
      await Case.xUpdateById(args.id, args.data)
    })
    return sb.build()
  }

  it('generates an UpdateCase input with every field optional', () => {
    const { schema } = buildSchema()
    const input = schema.getType('UpdateCase') as any
    const fields = input.getFields()
    expect(Object.keys(fields)).toEqual(['title', 'resolved'])
  })

  it('updates a record by id and returns the full model', async () => {
    const { schema, rootValue } = buildSchema()
    const result = await graphql({
      schema,
      rootValue,
      source: `mutation($id: ID!) {
        updateCase(id: $id, data: { resolved: true }) { id title resolved }
      }`,
      variableValues: {
        id: anomalyId,
      },
    })
    expect(result.errors).toBeUndefined()
    expect(result.data?.updateCase).toEqual({
      id: anomalyId,
      title: 'The Cortexiphan Anomaly',
      resolved: true,
    })
  })
})
