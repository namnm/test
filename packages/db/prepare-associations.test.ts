import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'

describe('prepareAssociations', () => {
  let warn: ReturnType<typeof vi.fn<(msg: string, condition?: unknown) => void>>
  let db: Db

  beforeEach(() => {
    warn = vi.fn<(msg: string, condition?: unknown) => void>()
    db = createNodejsDb('sqlite::memory:', {
      log: {
        debug: () => {},
        info: () => {},
        warn,
        error: () => {},
      },
    })
  })

  it('wires a belongsTo/hasMany pair with auto-generated foreign key and as', () => {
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

    expect(Case.$associations.belongsTo).toEqual([
      expect.objectContaining({
        to: Agent,
        foreignKey: 'agentId',
        as: 'agent',
        allowNull: true,
        linked: expect.objectContaining({
          to: Case,
          foreignKey: 'agentId',
        }),
      }),
    ])
    expect(Agent.$associations.hasMany).toEqual([
      expect.objectContaining({
        to: Case,
        foreignKey: 'agentId',
        as: 'cases',
      }),
    ])
    // every other association bucket is filled in empty
    expect(Case.$associations.hasMany).toEqual([])
    expect(Agent.$associations.belongsTo).toEqual([])

    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][1]).toBe('')
  })

  it('warns about a foreign-key-shaped field with no belongsTo association', () => {
    db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
      agentId: {
        type: 'STRING',
        allowNull: true,
      },
    })

    db.prepareAssociations()

    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][1]).toContain(
      'Case has no association for key agentId, expect belongsTo',
    )
  })

  it('suppresses the missing-association warning via associationsIgnore', () => {
    const Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
      agentId: {
        type: 'STRING',
        allowNull: true,
      },
    })
    Case.associationsIgnore = ['agentId']

    db.prepareAssociations()

    expect(warn.mock.calls[0][1]).toBe('')
  })

  it('warns about a conflicting "as" name matching an attribute', () => {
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
      agent: {
        type: 'STRING',
      },
    })
    Case.associationsOptions = () => ({
      belongsTo: [
        {
          to: Agent,
        },
      ],
    })

    db.prepareAssociations()

    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][1]).toContain(
      "Case.belongsTo.0.as is conflicted with atrribute name 'agent'",
    )
  })

  it('skips all wiring when ignoreAllAssociations is set', () => {
    const dbIgnored = createNodejsDb('sqlite::memory:', {
      ignoreAllAssociations: true,
      log: {
        debug: () => {},
        info: () => {},
        warn,
        error: () => {},
      },
    })
    const Agent = dbIgnored.xDefine('Agent', {
      name: {
        type: 'STRING',
      },
    })
    const Case = dbIgnored.xDefine('Case', {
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

    dbIgnored.prepareAssociations()

    expect(Case.$associations.belongsTo).toEqual([])
    expect(Case.$associations.hasMany).toEqual([])
    expect(warn).not.toHaveBeenCalled()
  })
})
