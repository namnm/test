import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'

describe('rawSqlOrderBy', () => {
  let db: Db

  beforeEach(() => {
    db = createNodejsDb('sqlite::memory:')
  })

  it('builds a single order-by clause', () => {
    expect(
      db.rawOrderBy([
        {
          tbl: 'Case',
          by: 'filedAt',
          direction: 'desc',
        },
      ]),
    ).toBe('`Case`.`filedAt` DESC')
  })

  it('builds multiple comma-separated order-by clauses', () => {
    expect(
      db.rawOrderBy([
        {
          tbl: 'Person',
          by: 'name',
          direction: 'asc',
        },
        {
          tbl: 'Case',
          by: 'severity',
          direction: 'desc',
        },
      ]),
    ).toBe('`Person`.`name` ASC, `Case`.`severity` DESC')
  })
})
