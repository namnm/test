import { describe, expect, it, vi } from 'vitest'

import { createNodejsDb } from '#/db'

describe('xDefine', () => {
  it('adds an auto-generated ulid id primary key', async () => {
    const db = createNodejsDb('sqlite::memory:')
    const Person = db.xDefine('Person', {
      name: {
        type: 'STRING',
      },
    })
    await db.sync()

    const created = await Person.xCreate({
      name: 'Olivia Dunham',
    } as any)
    expect(created.id).toBeTypeOf('string')
    expect(created.id.length).toBeGreaterThan(10)
    await db.close()
  })

  it('defaults allowNull to false unless explicitly set', () => {
    const db = createNodejsDb('sqlite::memory:')
    const Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
      notes: {
        type: 'STRING',
        allowNull: true,
      },
    })
    expect(Case.rawAttributes.title.allowNull).toBe(false)
    expect(Case.rawAttributes.notes.allowNull).toBe(true)
  })

  it('warns when a non id/date/json field allows null', () => {
    const warn = vi.fn()
    const db = createNodejsDb('sqlite::memory:', {
      log: {
        debug: () => {},
        info: () => {},
        warn,
        error: () => {},
      },
    })
    db.xDefine('Case', {
      notes: {
        type: 'STRING',
        allowNull: true,
      },
    })
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toContain('Case.notes')
  })

  it('does not warn for nullable date/json fields, or when ignoreAllowNull is set', () => {
    const warn = vi.fn()
    const db = createNodejsDb('sqlite::memory:', {
      log: {
        debug: () => {},
        info: () => {},
        warn,
        error: () => {},
      },
    })
    db.xDefine('Case', {
      filedAt: {
        type: 'DATE',
        allowNull: true,
      },
      meta: {
        type: 'JSON',
        allowNull: true,
      },
    })
    expect(warn).not.toHaveBeenCalled()

    const db2 = createNodejsDb('sqlite::memory:', {
      ignoreAllowNull: true,
      log: {
        debug: () => {},
        info: () => {},
        warn,
        error: () => {},
      },
    })
    db2.xDefine('Case', {
      notes: {
        type: 'STRING',
        allowNull: true,
      },
    })
    expect(warn).not.toHaveBeenCalled()
  })

  it('does not warn for nullable "Id" suffixed fields (foreign keys)', () => {
    const warn = vi.fn()
    const db = createNodejsDb('sqlite::memory:', {
      log: {
        debug: () => {},
        info: () => {},
        warn,
        error: () => {},
      },
    })
    db.xDefine('Case', {
      agentId: {
        type: 'STRING',
        allowNull: true,
      },
    })
    expect(warn).not.toHaveBeenCalled()
  })

  it('extends the model with the x* CRUD helpers', () => {
    const db = createNodejsDb('sqlite::memory:')
    const Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
    })
    expect(Case.xCreate).toBeTypeOf('function')
    expect(Case.xFind).toBeTypeOf('function')
    expect(Case.xUpdateById).toBeTypeOf('function')
    expect(Case.xDestroyById).toBeTypeOf('function')
  })
})
