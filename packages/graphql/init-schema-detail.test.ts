import { graphql } from 'graphql'
import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'
import type { Model } from '#/db/model'
import { GraphqlSchemaBuilder } from '#/graphql'

describe('initSchemaDetail', () => {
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
    sb.initSchemaDetail(Case).res(async () => undefined)
    return sb.build()
  }

  it('fetches a record by id', async () => {
    const { schema, rootValue } = buildSchema()
    const result = await graphql({
      schema,
      rootValue,
      source: 'query($id: ID!) { detailCase(id: $id) { id title } }',
      variableValues: {
        id: anomalyId,
      },
    })
    expect(result.errors).toBeUndefined()
    expect(result.data?.detailCase).toEqual({
      id: anomalyId,
      title: 'The Cortexiphan Anomaly',
    })
  })

  it('lets the res() callback redirect to a different record', async () => {
    const other = await Case.xCreate({
      title: 'The Amber Protocol',
    } as any)
    const sb = new GraphqlSchemaBuilder(db)
    sb.initSchema(Case)
    sb.initSchemaDetail(Case).res((async () => other.id) as any)
    const { schema, rootValue } = sb.build()

    const result = await graphql({
      schema,
      rootValue,
      source: 'query($id: ID!) { detailCase(id: $id) { title } }',
      variableValues: {
        id: anomalyId,
      },
    })
    expect(result.errors).toBeUndefined()
    expect(result.data?.detailCase).toEqual({
      title: 'The Amber Protocol',
    })
  })
})
