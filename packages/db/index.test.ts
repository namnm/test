import { describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'

describe('createNodejsDb', () => {
  it('throws for an unsupported dialect', () => {
    expect(() => createNodejsDb('mongodb://localhost/test')).toThrow(
      'Dialect mongodb is not supported',
    )
  })

  it('creates a working sqlite in-memory db', async () => {
    const db = createNodejsDb('sqlite::memory:')
    expect(db.getDialect()).toBe('sqlite')
    await db.authenticate()
    await db.close()
  })

  it('parses host/port/username/password/database from a uri', () => {
    const db = createNodejsDb(
      'postgres://walter:bishop@massive-dynamic.local:5433/fringe',
    )
    expect(db.getDialect()).toBe('postgres')
    expect((db as any).options.host).toBe('massive-dynamic.local')
    expect((db as any).options.port).toBe('5433')
    expect((db as any).config.database).toBe('fringe')
    expect((db as any).config.username).toBe('walter')
    expect((db as any).config.password).toBe('bishop')
  })

  it('extends the db instance with the raw sql / xDefine helpers', () => {
    const db = createNodejsDb('sqlite::memory:')
    expect(db.xDefine).toBeTypeOf('function')
    expect(db.rawSqlSelect).toBeTypeOf('function')
    expect(db.rawSqlWhere).toBeTypeOf('function')
    expect(db.prepareAssociations).toBeTypeOf('function')
    expect(db.sql).toBe(String.raw)
  })

  it('passes through custom options such as logging', async () => {
    let called = false
    const db = createNodejsDb('sqlite::memory:', {
      logging: true,
      log: {
        debug: () => {
          called = true
        },
        info: () => {},
        warn: () => {},
        error: () => {},
      },
    })
    await db.query('SELECT 1')
    expect(called).toBe(true)
    await db.close()
  })
})
