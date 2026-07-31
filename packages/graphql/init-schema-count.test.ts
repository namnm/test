import { graphql } from 'graphql'
import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'
import type { Model } from '#/db/model'
import { GraphqlSchemaBuilder } from '#/graphql'

describe('initSchemaCount', () => {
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
    await Case.xBulkCreate([
      {
        title: 'The Cortexiphan Anomaly',
        resolved: true,
      },
      {
        title: 'The Amber Protocol',
        resolved: true,
      },
      {
        title: 'Massive Dynamic Containment Breach',
        resolved: false,
      },
    ] as any)
  })

  const buildSchema = () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.initSchema(Case)
    sb.initSchemaCount(Case).res(async () => ({}))
    return sb.build()
  }

  it('counts all records with no filter', async () => {
    const { schema, rootValue } = buildSchema()
    const result = await graphql({
      schema,
      rootValue,
      source: 'query { countCase } ',
    })
    expect(result.errors).toBeUndefined()
    expect(result.data?.countCase).toBe(3)
  })

  it('counts records matching a filter', async () => {
    const { schema, rootValue } = buildSchema()
    const result = await graphql({
      schema,
      rootValue,
      source: 'query { countCase(filter: { resolved: true }) }',
    })
    expect(result.errors).toBeUndefined()
    expect(result.data?.countCase).toBe(2)
  })

  it('combines the query filter with extra where conditions from res()', async () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.initSchema(Case)
    sb.initSchemaCount(Case).res(async () => ({
      resolved: true,
    }))
    const { schema, rootValue } = sb.build()

    const result = await graphql({
      schema,
      rootValue,
      source: 'query { countCase(filter: { title: "The Amber Protocol" }) }',
    })
    expect(result.errors).toBeUndefined()
    expect(result.data?.countCase).toBe(1)
  })
})
