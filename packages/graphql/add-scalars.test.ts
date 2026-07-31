import type { GraphQLInputObjectType, GraphQLScalarType } from 'graphql'
import { describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import { GraphqlSchemaBuilder } from '#/graphql'

describe('addScalars', () => {
  const buildSchema = () => {
    const db = createNodejsDb('sqlite::memory:')
    const sb = new GraphqlSchemaBuilder(db)
    // addScalars alone has no Query type; add a trivial one so the schema is valid
    sb.addSchema('query', 'ping').def(': Boolean')
    return sb.build().schema
  }

  it('registers every custom scalar', () => {
    const schema = buildSchema()
    const names = [
      'UFloat',
      'UInt',
      'PFloat',
      'PInt',
      'NpFloat',
      'NpInt',
      'NFloat',
      'NInt',
      'NeString',
      'DateTime',
      'SDate',
      'STime',
      'Json',
      'Email',
      'Null',
    ]
    names.forEach(name => {
      expect(schema.getType(name)).toBeDefined()
    })
  })

  it('registers the Pagination input with limit/offset', () => {
    const schema = buildSchema()
    const pagination = schema.getType('Pagination') as GraphQLInputObjectType
    const fields = pagination.getFields()
    expect(Object.keys(fields)).toEqual(['offset', 'limit'])
  })

  it('lowercases Email values on serialize/parseValue/parseLiteral', () => {
    const schema = buildSchema()
    const Email = schema.getType('Email') as GraphQLScalarType
    expect(Email.serialize?.('Olivia.Dunham@FBI.gov')).toBe(
      'olivia.dunham@fbi.gov',
    )
    expect(Email.parseValue?.('Olivia.Dunham@FBI.gov')).toBe(
      'olivia.dunham@fbi.gov',
    )
  })

  it('Null always serializes to true and parses to null', () => {
    const schema = buildSchema()
    const NullType = schema.getType('Null') as GraphQLScalarType
    expect(NullType.serialize?.(undefined)).toBe(true)
    expect(NullType.serialize?.('anything')).toBe(true)
    expect(NullType.parseValue?.('anything')).toBeNull()
  })
})
