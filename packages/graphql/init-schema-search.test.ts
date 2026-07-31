import { graphql } from 'graphql'
import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'
import type { Model } from '#/db/model'
import { GraphqlSchemaBuilder } from '#/graphql'

describe('initSchemaSearch', () => {
  let db: Db
  let Case: Model

  beforeEach(async () => {
    db = createNodejsDb('sqlite::memory:')
    Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
      severity: {
        type: 'INTEGER',
        defaultValue: 0,
      },
    })
    db.prepareAssociations()
    await db.sync()
    await Case.xBulkCreate([
      {
        title: 'Massive Dynamic Containment Breach',
        severity: 2,
      },
      {
        title: 'The Cortexiphan Anomaly',
        severity: 1,
      },
      {
        title: 'The Amber Protocol',
        severity: 3,
      },
    ] as any)
  })

  const buildSchema = () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.initSchema(Case)
    sb.initSchemaSearch(Case).res(async () => ({}))
    return sb.build()
  }

  it('finds all records with no filter', async () => {
    const { schema, rootValue } = buildSchema()
    const result = await graphql({
      schema,
      rootValue,
      source: 'query { searchCase { title } }',
    })
    expect(result.errors).toBeUndefined()
    expect(result.data?.searchCase).toHaveLength(3)
  })

  it('filters results', async () => {
    const { schema, rootValue } = buildSchema()
    const result = await graphql({
      schema,
      rootValue,
      source:
        'query { searchCase(filter: { title: "The Cortexiphan Anomaly" }) { title } }',
    })
    expect(result.errors).toBeUndefined()
    expect(result.data?.searchCase).toEqual([
      {
        title: 'The Cortexiphan Anomaly',
      },
    ])
  })

  it('orders results', async () => {
    const { schema, rootValue } = buildSchema()
    const result = await graphql({
      schema,
      rootValue,
      source: 'query { searchCase(order: [severity_asc]) { title } }',
    })
    expect(result.errors).toBeUndefined()
    expect(result.data?.searchCase).toEqual([
      {
        title: 'The Cortexiphan Anomaly',
      },
      {
        title: 'Massive Dynamic Containment Breach',
      },
      {
        title: 'The Amber Protocol',
      },
    ])
  })

  it('paginates results', async () => {
    const { schema, rootValue } = buildSchema()
    const result = await graphql({
      schema,
      rootValue,
      source:
        'query { searchCase(order: [severity_asc], page: { limit: 1, offset: 1 }) { title } }',
    })
    expect(result.errors).toBeUndefined()
    expect(result.data?.searchCase).toEqual([
      {
        title: 'Massive Dynamic Containment Breach',
      },
    ])
  })

  it('lets the res() callback add extra where conditions via ctx.where', async () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.initSchema(Case)
    sb.initSchemaSearch(Case).res(async () => ({
      where: {
        severity: 3,
      },
    }))
    const { schema, rootValue } = sb.build()

    const result = await graphql({
      schema,
      rootValue,
      source: 'query { searchCase { title } }',
    })
    expect(result.errors).toBeUndefined()
    expect(result.data?.searchCase).toEqual([
      {
        title: 'The Amber Protocol',
      },
    ])
  })
})
