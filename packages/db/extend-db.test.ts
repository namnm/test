import S, { Sequelize } from 'sequelize'
import { describe, expect, it } from 'vitest'

import type { Db } from '#/db/db'
import { extendDb } from '#/db/extend-db'

const createRawDb = () =>
  new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: false,
  })

describe('extendDb', () => {
  it('wires $options, $log and all the raw sql / xDefine helpers', () => {
    const raw = createRawDb()
    const log = {
      debug: () => {},
      info: () => {},
      warn: () => {},
      error: () => {},
    }
    const options = {
      ignoreAllowNull: true,
      log,
    }
    extendDb(S, raw as any, options as any)
    const db = raw as unknown as Db

    expect(db.$options).toBe(options)
    expect(db.$log).toBe(log)
    expect(db.sql).toBe(String.raw)
    expect(db.xDefine).toBeTypeOf('function')
    expect(db.rawSqlSelect).toBeTypeOf('function')
    expect(db.rawSqlSelectLiteral).toBeTypeOf('function')
    expect(db.rawSqlWhere).toBeTypeOf('function')
    expect(db.rawSqlPaginate).toBeTypeOf('function')
    expect(db.rawOrderBy).toBeTypeOf('function')
    expect(db.q).toBeTypeOf('function')
    expect(db.qLiteral).toBeTypeOf('function')
    expect(db.uq).toBeTypeOf('function')
    expect(db.prepareAssociations).toBeTypeOf('function')
  })

  it('xDefine creates a working model', async () => {
    const raw = createRawDb()
    extendDb(S, raw as any, {} as any)
    const db = raw as unknown as Db
    const Person = db.xDefine('Person', {
      name: {
        type: 'STRING',
      },
    })
    await db.sync()
    const created = await Person.xCreate({
      name: 'Astrid Farnsworth',
    } as any)
    expect(created.name).toBe('Astrid Farnsworth')
    await db.close()
  })

  it('q / uq quote and unquote identifiers', () => {
    const raw = createRawDb()
    extendDb(S, raw as any, {} as any)
    const db = raw as unknown as Db
    const quoted = db.q('Person', 'id')
    expect(quoted).toContain('Person')
    expect(db.uq(quoted)).toBe('Person.id')
  })

  it('rawSqlWhere builds a where fragment', () => {
    const raw = createRawDb()
    extendDb(S, raw as any, {} as any)
    const db = raw as unknown as Db
    expect(db.rawSqlWhere('Person')).toBe('TRUE')
    expect(
      db.rawSqlWhere('Person', {
        id: '1',
      }),
    ).toContain("= '1'")
  })
})
