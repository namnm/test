import { printSchema } from 'graphql'
import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'
import type { Model } from '#/db/model'
import { GraphqlSchemaBuilder } from '#/graphql'

describe('initSchema', () => {
  let db: Db
  let Case: Model
  let Agent: Model

  beforeEach(async () => {
    db = createNodejsDb('sqlite::memory:')
    Agent = db.xDefine('Agent', {
      name: {
        type: 'STRING',
      },
    })
    Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
      agentId: {
        type: 'STRING',
        allowNull: true,
      },
    })
    Case.associationsOptions = () => ({
      belongsTo: [
        {
          to: Agent,
        },
      ],
    })
    Agent.associationsOptions = () => ({
      hasMany: [
        {
          to: Case,
        },
      ],
    })
    db.prepareAssociations()
    await db.sync()
  })

  it('defines the model type and its filter input', () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.initSchema(Case)
    sb.initSchema(Agent)
    sb.initSchemaSearch(Case).res(async () => ({}))
    const sdl = printSchema(sb.build().schema)

    expect(sdl).toContain('title: String!')
    expect(sdl).toContain('input CaseFilter')
  })

  it('adds a belongsTo relation field to the owning type', () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.initSchema(Case)
    sb.initSchema(Agent)
    sb.initSchemaSearch(Case).res(async () => ({}))
    const sdl = printSchema(sb.build().schema)

    expect(sdl).toMatch(/type Case \{[^}]*\bagent: Agent\b/s)
  })

  it('adds hasMany relation + count fields to the referenced type', () => {
    const sb = new GraphqlSchemaBuilder(db)
    sb.initSchema(Case)
    sb.initSchema(Agent)
    sb.initSchemaSearch(Case).res(async () => ({}))
    const sdl = printSchema(sb.build().schema)

    expect(sdl).toMatch(/type Agent \{[^}]*\bcases\(/s)
    expect(sdl).toMatch(/type Agent \{[^}]*\bcasesCount\(/s)
  })

  it('skips relation fields entirely when ignoreAllAssociations is set', () => {
    const dbIgnored = createNodejsDb('sqlite::memory:', {
      ignoreAllAssociations: true,
    })
    const IgnoredAgent = dbIgnored.xDefine('Agent', {
      name: {
        type: 'STRING',
      },
    })
    const IgnoredCase = dbIgnored.xDefine('Case', {
      title: {
        type: 'STRING',
      },
      agentId: {
        type: 'STRING',
        allowNull: true,
      },
    })
    IgnoredCase.associationsOptions = () => ({
      belongsTo: [
        {
          to: IgnoredAgent,
        },
      ],
    })
    dbIgnored.prepareAssociations()

    const sb = new GraphqlSchemaBuilder(dbIgnored)
    sb.initSchema(IgnoredCase)
    sb.addSchema('query', 'ping').def(': Boolean')
    const sdl = printSchema(sb.build().schema)

    expect(sdl).not.toMatch(/type Case \{[^}]*\bagent:/s)
  })
})
