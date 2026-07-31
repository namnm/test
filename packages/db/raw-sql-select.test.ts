import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'

describe('rawSqlSelect', () => {
  let db: Db

  beforeEach(async () => {
    db = createNodejsDb('sqlite::memory:')
    db.xDefine('Person', {
      name: {
        type: 'STRING',
      },
    })
    await db.sync()
  })

  it('selects all columns with no where', () => {
    expect(db.rawSqlSelect('Person')).toBe('SELECT * FROM `Person`')
  })

  it('includes a WHERE clause when given conditions', () => {
    expect(
      db.rawSqlSelect('Person', {
        id: '1',
      }),
    ).toBe("SELECT * FROM `Person` WHERE `Person`.`id` = '1'")
  })

  it('selects a single column when the table is dotted', () => {
    expect(db.rawSqlSelect('Person.name')).toBe('SELECT `name` FROM `Person`')
  })
})
