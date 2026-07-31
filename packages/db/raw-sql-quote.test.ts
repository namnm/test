import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'

describe('rawSqlQuote / rawSqlUnquote round-trip', () => {
  let db: Db

  beforeEach(() => {
    db = createNodejsDb('sqlite::memory:')
  })

  it('quotes a single identifier', () => {
    expect(db.q('Person')).toBe('`Person`')
  })

  it('quotes a dotted identifier', () => {
    expect(db.q('Person', 'id')).toBe('`Person`.`id`')
  })

  it('uq unquotes a quoted identifier back to the original', () => {
    expect(db.uq(db.q('Person', 'id'))).toBe('Person.id')
  })
})
