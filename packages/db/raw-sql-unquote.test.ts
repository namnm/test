import { describe, expect, it } from 'vitest'

import { rawSqlUnquote } from '#/db/raw-sql-unquote'

describe('rawSqlUnquote', () => {
  it('strips double quotes', () => {
    expect(rawSqlUnquote('"Person"')).toBe('Person')
  })

  it('strips backticks', () => {
    expect(rawSqlUnquote('`Person`')).toBe('Person')
  })

  it('strips single quotes', () => {
    expect(rawSqlUnquote("'Person'")).toBe('Person')
  })

  it('leaves unquoted identifiers unchanged', () => {
    expect(rawSqlUnquote('Person')).toBe('Person')
  })

  it('unquotes each dotted segment independently', () => {
    expect(rawSqlUnquote('"Person"."name"')).toBe('Person.name')
  })

  it('leaves a segment unchanged if only one side is quoted', () => {
    expect(rawSqlUnquote('"Person.name')).toBe('"Person.name')
  })
})
