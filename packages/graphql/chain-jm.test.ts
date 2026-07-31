import { set } from 'lodash'
import { describe, expect, it } from 'vitest'

import { chainJm } from '#/graphql/chain-jm'

describe('chainJm', () => {
  it('pushes a field-level joinMonster extension', () => {
    const jms: any[] = []
    chainJm(jms, 'type', 'Case', 'agent', {
      sqlTable: 'Agent',
    })
    expect(jms).toEqual([
      set({}, 'Case.fields.agent.extensions.joinMonster', {
        sqlTable: 'Agent',
      }),
    ])
  })

  it('pushes a type-level joinMonster extension when there is no field', () => {
    const jms: any[] = []
    chainJm(jms, 'type', 'Case', '', {
      sqlTable: 'Case',
    })
    expect(jms).toEqual([
      set({}, 'Case.extensions.joinMonster', {
        sqlTable: 'Case',
      }),
    ])
  })

  it('splits a "type" jm.fields map into individual field entries plus the parent', () => {
    const jms: any[] = []
    const jm = {
      sqlTable: 'Case',
      fields: {
        agent: {
          sqlJoin: () => 'x',
        },
      },
    }
    const agentJm = jm.fields.agent
    chainJm(jms, 'type', 'Case', '', jm)

    expect(jms).toEqual([
      set({}, 'Case.fields.agent.extensions.joinMonster', agentJm),
      set({}, 'Case.extensions.joinMonster', {
        sqlTable: 'Case',
      }),
    ])
    // fields gets deleted off the original jm object before the parent push
    expect(jm).not.toHaveProperty('fields')
  })
})
