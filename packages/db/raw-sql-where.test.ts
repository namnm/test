import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'

describe('rawSqlWhere', () => {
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

  it('returns TRUE when there is no condition', () => {
    expect(db.rawSqlWhere('Person')).toBe('TRUE')
  })

  it('returns just the where fragment (without SELECT/FROM)', () => {
    expect(
      db.rawSqlWhere('Person', {
        id: '1',
      }),
    ).toBe("`Person`.`id` = '1'")
  })
})
