import { describe, expect, it } from 'vitest'

import { getFieldType } from '#/graphql/get-field-type'

describe('getFieldType', () => {
  it('maps id and *Id fields to ID regardless of column type', () => {
    expect(getFieldType('id', 'STRING')).toBe('ID')
    expect(getFieldType('agentId', 'STRING')).toBe('ID')
    expect(getFieldType('agentId', 'INTEGER')).toBe('ID')
  })

  it('maps BOOLEAN to Boolean', () => {
    expect(getFieldType('resolved', 'BOOLEAN')).toBe('Boolean')
  })

  it('maps INTEGER to Int', () => {
    expect(getFieldType('severity', 'INTEGER')).toBe('Int')
  })

  it('maps FLOAT to Float', () => {
    expect(getFieldType('threatIndex', 'FLOAT')).toBe('Float')
  })

  it('maps STRING, ENUM and TEXT to String', () => {
    expect(getFieldType('title', 'STRING')).toBe('String')
    expect(getFieldType('status', 'ENUM')).toBe('String')
    expect(getFieldType('summary', 'TEXT')).toBe('String')
  })

  it('maps DATE to DateTime', () => {
    expect(getFieldType('filedAt', 'DATE')).toBe('DateTime')
  })

  it('maps JSON to Json', () => {
    expect(getFieldType('meta', 'JSON')).toBe('Json')
  })

  it('throws for an unsupported db type', () => {
    expect(() => getFieldType('weird', 'BLOB')).toThrow(
      'Db type BLOB is not supported',
    )
  })
})
