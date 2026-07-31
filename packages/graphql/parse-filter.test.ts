import { describe, expect, it } from 'vitest'

import { createNodejsDb, Op } from '#/db'
import type { Db } from '#/db/db'
import type { Model } from '#/db/model'
import { parseFilter } from '#/graphql/parse-filter'

describe('parseFilter', () => {
  let db: Db
  let Case: Model
  let Agent: Model

  const setup = () => {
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
  }

  it('returns undefined for no filter or an empty filter', () => {
    setup()
    expect(parseFilter(Case, undefined)).toBeUndefined()
    expect(parseFilter(Case, {})).toBeUndefined()
  })

  it('defaults a bare field to an equality check', () => {
    setup()
    expect(
      parseFilter(Case, {
        title: 'The Cortexiphan Anomaly',
      }),
    ).toEqual({
      title: {
        [Op.eq]: 'The Cortexiphan Anomaly',
      },
    })
  })

  it('parses a "_ne" suffix as not-equal', () => {
    setup()
    expect(
      parseFilter(Case, {
        title_ne: 'The Cortexiphan Anomaly',
      } as any),
    ).toEqual({
      title: {
        [Op.ne]: 'The Cortexiphan Anomaly',
      },
    })
  })

  it('parses "_in" / "_notIn" suffixes', () => {
    setup()
    expect(
      parseFilter(Case, {
        title_in: ['The Cortexiphan Anomaly', 'The Amber Protocol'],
      } as any),
    ).toEqual({
      title: {
        [Op.in]: ['The Cortexiphan Anomaly', 'The Amber Protocol'],
      },
    })
    expect(
      parseFilter(Case, {
        title_notIn: ['The Cortexiphan Anomaly', 'The Amber Protocol'],
      } as any),
    ).toEqual({
      title: {
        [Op.notIn]: ['The Cortexiphan Anomaly', 'The Amber Protocol'],
      },
    })
  })

  it('combines multiple fields under Op.and', () => {
    setup()
    expect(
      parseFilter(Case, {
        title: 'The Cortexiphan Anomaly',
        agentId: '1',
      } as any),
    ).toEqual({
      [Op.and]: [
        {
          title: {
            [Op.eq]: 'The Cortexiphan Anomaly',
          },
        },
        {
          agentId: {
            [Op.eq]: '1',
          },
        },
      ],
    })
  })

  it('flattens an AND array of sub-filters', () => {
    setup()
    expect(
      parseFilter(Case, {
        AND: [
          {
            title: 'The Cortexiphan Anomaly',
          },
          {
            agentId: '1',
          },
        ],
      } as any),
    ).toEqual({
      [Op.and]: [
        {
          title: {
            [Op.eq]: 'The Cortexiphan Anomaly',
          },
        },
        {
          agentId: {
            [Op.eq]: '1',
          },
        },
      ],
    })
  })

  it('wraps an OR array of sub-filters under Op.or', () => {
    setup()
    expect(
      parseFilter(Case, {
        OR: [
          {
            title: 'The Cortexiphan Anomaly',
          },
          {
            title: 'The Amber Protocol',
          },
        ],
      } as any),
    ).toEqual({
      [Op.or]: [
        {
          title: {
            [Op.eq]: 'The Cortexiphan Anomaly',
          },
        },
        {
          title: {
            [Op.eq]: 'The Amber Protocol',
          },
        },
      ],
    })
  })

  it('returns the single OR branch directly when there is only one', () => {
    setup()
    expect(
      parseFilter(Case, {
        OR: [
          {
            title: 'The Cortexiphan Anomaly',
          },
        ],
      } as any),
    ).toEqual({
      title: {
        [Op.eq]: 'The Cortexiphan Anomaly',
      },
    })
  })

  it('negates a NOT sub-filter', () => {
    setup()
    expect(
      parseFilter(Case, {
        NOT: {
          title: 'The Cortexiphan Anomaly',
        },
      } as any),
    ).toEqual({
      title: {
        [Op.eq]: 'The Cortexiphan Anomaly',
      },
    })
  })

  it('handles "_some" on a belongsTo association using a sub-select', () => {
    setup()
    const result = parseFilter(Case, {
      agent_some: {
        name: 'Olivia Dunham',
      },
    } as any) as any
    expect(Object.keys(result)).toEqual(['agentId'])
    expect(result.agentId[Op.in]).toBeDefined()
  })

  it('handles "_none" on a hasMany association using a sub-select', () => {
    setup()
    const result = parseFilter(Agent, {
      cases_none: {
        title: 'The Amber Protocol',
      },
    } as any) as any
    expect(Object.keys(result)).toEqual(['id'])
    expect(result.id[Op.notIn]).toBeDefined()
  })
})
