import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'

describe('rawSqlPaginate', () => {
  let db: Db

  beforeEach(async () => {
    db = createNodejsDb('sqlite::memory:')
    db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
    })
    await db.sync()
  })

  const order = [
    {
      tbl: 'Case',
      by: 'id',
      direction: 'desc' as const,
    },
  ]

  it('defaults to limit 100 and offset 0', () => {
    expect(
      db.rawSqlPaginate({
        tbl: 'Case',
        order,
      }),
    ).toBe('TRUE ORDER BY `Case`.`id` DESC LIMIT 100 OFFSET 0')
  })

  it('uses the given limit and offset', () => {
    expect(
      db.rawSqlPaginate({
        tbl: 'Case',
        order,
        page: {
          limit: 5,
          offset: 10,
        },
      }),
    ).toBe('TRUE ORDER BY `Case`.`id` DESC LIMIT 5 OFFSET 10')
  })

  it('caps limit at 1000', () => {
    expect(
      db.rawSqlPaginate({
        tbl: 'Case',
        order,
        page: {
          limit: 5000,
        },
      }),
    ).toContain('LIMIT 1000')
  })

  it('allows a limit of exactly 0', () => {
    expect(
      db.rawSqlPaginate({
        tbl: 'Case',
        order,
        page: {
          limit: 0,
        },
      }),
    ).toContain('LIMIT 0')
  })

  it('includes the where fragment when given a filter', () => {
    expect(
      db.rawSqlPaginate({
        tbl: 'Case',
        where: {
          id: '1',
        },
        order,
      }),
    ).toContain("`Case`.`id` = '1'")
  })
})
