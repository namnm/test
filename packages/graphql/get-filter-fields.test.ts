import { describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import { getFilterFields, getFilterName } from '#/graphql/get-filter-fields'

describe('getFilterName', () => {
  it('appends "Filter" to the model name', () => {
    const db = createNodejsDb('sqlite::memory:')
    const Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
    })
    expect(getFilterName(Case)).toBe('CaseFilter')
  })
})

describe('getFilterFields', () => {
  it('includes AND/OR/NOT combinators', () => {
    const db = createNodejsDb('sqlite::memory:')
    const Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
    })
    db.prepareAssociations()
    const fields = getFilterFields(Case)
    expect(fields.AND).toBe('[CaseFilter!]')
    expect(fields.OR).toBe('[CaseFilter!]')
    expect(fields.NOT).toBe('CaseFilter')
  })

  it('adds equality/ne/in/notIn for every field, id gets no more', () => {
    const db = createNodejsDb('sqlite::memory:')
    const Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
    })
    db.prepareAssociations()
    const fields = getFilterFields(Case)

    expect(fields.id).toBe('ID')
    expect(fields.id_ne).toBe('ID')
    expect(fields.id_in).toBe('[ID!]')
    expect(fields.id_notIn).toBe('[ID!]')
    expect(fields.id_lt).toBeUndefined()
  })

  it('adds comparison operators for non-boolean, non-id fields', () => {
    const db = createNodejsDb('sqlite::memory:')
    const Case = db.xDefine('Case', {
      severity: {
        type: 'INTEGER',
      },
    })
    db.prepareAssociations()
    const fields = getFilterFields(Case)

    expect(fields.severity_lt).toBe('Int')
    expect(fields.severity_lte).toBe('Int')
    expect(fields.severity_gt).toBe('Int')
    expect(fields.severity_gte).toBe('Int')
  })

  it('adds like-family operators only for string fields', () => {
    const db = createNodejsDb('sqlite::memory:')
    const Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
      severity: {
        type: 'INTEGER',
      },
    })
    db.prepareAssociations()
    const fields = getFilterFields(Case)

    expect(fields.title_like).toBe('String')
    expect(fields.title_notLike).toBe('String')
    expect(fields.title_startsWith).toBe('String')
    expect(fields.title_endsWith).toBe('String')
    expect(fields.title_substring).toBe('String')
    expect(fields.severity_like).toBeUndefined()
  })

  it('adds iLike operators only for the postgres dialect', () => {
    const dbSqlite = createNodejsDb('sqlite::memory:')
    const CaseSqlite = dbSqlite.xDefine('Case', {
      title: {
        type: 'STRING',
      },
    })
    dbSqlite.prepareAssociations()
    expect(getFilterFields(CaseSqlite).title_iLike).toBeUndefined()

    const dbPg = createNodejsDb(
      'postgres://walter:bishop@localhost:5432/fringe',
    )
    const CasePg = dbPg.xDefine('Case', {
      title: {
        type: 'STRING',
      },
    })
    dbPg.prepareAssociations()
    expect(getFilterFields(CasePg).title_iLike).toBe('String')
    expect(getFilterFields(CasePg).title_notILike).toBe('String')
  })

  it('skips json fields', () => {
    const db = createNodejsDb('sqlite::memory:')
    const Case = db.xDefine('Case', {
      meta: {
        type: 'JSON',
      },
    })
    db.prepareAssociations()
    const fields = getFilterFields(Case)
    expect(fields.meta).toBeUndefined()
  })

  it('rejects an attribute containing an underscore', () => {
    const db = createNodejsDb('sqlite::memory:')
    const Case = db.xDefine('Case', {
      my_field: {
        type: 'STRING',
      },
    })
    expect(() => getFilterFields(Case)).toThrow(
      'Invalid character _ in Case.my_field',
    )
  })

  it('adds "as_some" / "as_none" filters for every association', () => {
    const db = createNodejsDb('sqlite::memory:')
    const Agent = db.xDefine('Agent', {
      name: {
        type: 'STRING',
      },
    })
    const Case = db.xDefine('Case', {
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

    expect(getFilterFields(Case).agent_some).toBe('AgentFilter')
    expect(getFilterFields(Case).agent_none).toBe('AgentFilter')
    expect(getFilterFields(Agent).cases_some).toBe('CaseFilter')
    expect(getFilterFields(Agent).cases_none).toBe('CaseFilter')
  })
})
