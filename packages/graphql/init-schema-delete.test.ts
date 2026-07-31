import { graphql } from 'graphql'
import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'
import type { Model } from '#/db/model'
import { GraphqlSchemaBuilder } from '#/graphql'

describe('initSchemaDelete', () => {
  let db: Db
  let Case: Model
  let anomalyId: string

  beforeEach(async () => {
    db = createNodejsDb('sqlite::memory:')
    Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
    })
    db.prepareAssociations()
    await db.sync()
    anomalyId = (
      await Case.xCreate({
        title: 'The Cortexiphan Anomaly',
      } as any)
    ).id
  })

  const buildSchema = () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.initSchema(Case)
    // a mutation-only schema has no Query root type, which graphql-js
    // requires to exist even if nothing ever queries it
    sb.addSchema('query', 'ping').def(': Boolean')
    sb.initSchemaDelete(Case).res(async (parent, args) => {
      await Case.xDestroyById(args.id)
    })
    return sb.build()
  }

  it('returns the model type populated with just the deleted id', async () => {
    const { schema, rootValue } = buildSchema()
    const result = await graphql({
      schema,
      rootValue,
      source: 'mutation($id: ID!) { deleteCase(id: $id) { id } }',
      variableValues: {
        id: anomalyId,
      },
    })
    expect(result.errors).toBeUndefined()
    expect(result.data?.deleteCase).toEqual({
      id: anomalyId,
    })
  })

  it('actually removes the record', async () => {
    const { schema, rootValue } = buildSchema()
    await graphql({
      schema,
      rootValue,
      source: 'mutation($id: ID!) { deleteCase(id: $id) { id } }',
      variableValues: {
        id: anomalyId,
      },
    })
    expect(await Case.xExistsById(anomalyId)).toBe(false)
  })
})
