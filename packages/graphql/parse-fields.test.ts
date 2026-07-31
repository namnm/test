import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'
import type { Model } from '#/db/model'
import {
  parseFields,
  parseModelFields,
  parseObjectFields,
} from '#/graphql/parse-fields'

describe('parseObjectFields', () => {
  it('returns an empty array for no object', () => {
    expect(parseObjectFields()).toEqual([])
  })

  it('converts an object into "k: v" strings, preserving order', () => {
    expect(
      parseObjectFields({
        title: 'String',
        severity: 'Int',
      }),
    ).toEqual(['title: String', 'severity: Int'])
  })
})

describe('parseModelFields / parseFields', () => {
  let db: Db
  let Case: Model
  let warn: ReturnType<typeof vi.fn<(msg: string, condition?: unknown) => void>>

  beforeEach(async () => {
    warn = vi.fn<(msg: string, condition?: unknown) => void>()
    db = createNodejsDb('sqlite::memory:', {
      log: {
        debug: () => {},
        info: () => {},
        warn,
        error: () => {},
      },
    })
    Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
      resolved: {
        type: 'BOOLEAN',
        allowNull: true,
        defaultValue: false,
      },
    })
    await db.sync()
  })

  it('lists every attribute with its graphql type and nullability', () => {
    expect(parseModelFields(Case)).toEqual(
      expect.arrayContaining([
        'title: String!',
        'resolved: Boolean',
        'id: ID!',
        'createdAt: DateTime!',
      ]),
    )
  })

  it('respects an include filter', () => {
    expect(
      parseModelFields(Case, {
        include: ['title'],
      }),
    ).toEqual(['title: String!'])
  })

  it('respects an exclude filter', () => {
    const fields = parseModelFields(Case, {
      exclude: ['title'],
    })
    expect(fields).not.toContain('title: String!')
    expect(fields).toContain('id: ID!')
  })

  it('warns when both include and exclude are given', () => {
    parseFields(Case, {
      include: ['title'],
      exclude: ['resolved'],
    })
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('found both include and exclude in Case'),
    )
  })

  it('makes every field nullable for an update mutation', () => {
    const fields = parseModelFields(Case, {
      mutation: 'update',
    })
    expect(fields).toContain('title: String')
  })

  it('excludes id/createdAt/updatedAt on a create mutation by default', () => {
    const fields = parseFields(Case, {
      mutation: 'create',
    })
    expect(fields.some(f => f.startsWith('id:'))).toBe(false)
    expect(fields.some(f => f.startsWith('createdAt:'))).toBe(false)
  })

  it('keeps the builtin mutation exclusions when ignoreMutationExclude is set', () => {
    const fields = parseFields(Case, {
      mutation: 'create',
      ignoreMutationExclude: true,
    })
    expect(fields.some(f => f.startsWith('id:'))).toBe(true)
  })

  it('appends virtual fields', () => {
    const fields = parseFields(Case, {
      virtual: {
        classification: 'String',
      },
    })
    expect(fields).toContain('classification: String')
  })
})
