import { describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import {
  getOrderByFields,
  getOrderByName,
  parseOrderBy,
} from '#/graphql/get-order-by-fields'

describe('parseOrderBy', () => {
  it('parses a plain "field_direction" order', () => {
    expect(parseOrderBy('title_asc')).toEqual({
      as: undefined,
      by: 'title',
      direction: 'asc',
    })
  })

  it('parses an association "as_field_direction" order', () => {
    expect(parseOrderBy('agent_name_desc')).toEqual({
      as: 'agent',
      by: 'name',
      direction: 'desc',
    })
  })

  it('returns undefined for a falsy or non-string input', () => {
    expect(parseOrderBy('')).toBeUndefined()
    expect(parseOrderBy(undefined as any)).toBeUndefined()
    expect(parseOrderBy(null as any)).toBeUndefined()
  })
})

describe('getOrderByName', () => {
  it('appends "OrderBy" to the model name', () => {
    const db = createNodejsDb('sqlite::memory:')
    const Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
    })
    expect(getOrderByName(Case)).toBe('CaseOrderBy')
  })
})

describe('getOrderByFields', () => {
  it('lists asc/desc for every non-json attribute', () => {
    const db = createNodejsDb('sqlite::memory:')
    const Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
      meta: {
        type: 'JSON',
      },
    })
    db.prepareAssociations()

    const fields = getOrderByFields(Case)
    expect(fields).toEqual(
      expect.arrayContaining([
        'title_asc',
        'title_desc',
        'id_asc',
        'id_desc',
        'createdAt_asc',
        'createdAt_desc',
      ]),
    )
    // json fields are not orderable
    expect(fields).not.toContain('meta_asc')
  })

  it('adds count order-by fields for a hasMany association', () => {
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

    expect(getOrderByFields(Agent)).toEqual(
      expect.arrayContaining(['cases_count_asc', 'cases_count_desc']),
    )
  })

  it('adds "as_field" order-by fields for a belongsTo association', () => {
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

    expect(getOrderByFields(Case)).toEqual(
      expect.arrayContaining(['agent_name_asc', 'agent_name_desc']),
    )
  })
})
