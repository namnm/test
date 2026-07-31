import type { AbstractDataType } from '#/db'
import type {
  Association,
  AssociationTypes,
  BelongsTo,
  BelongsToMany,
  HasMany,
  HasOne,
} from '#/db/associations'
import type { Model } from '#/db/model'
import type { RawSqlOrderBy } from '#/db/raw-sql-order-by'
import { getFieldType } from '#/graphql/get-field-type'

export const getOrderByName = (m: Model) => `${m.name}OrderBy`

export const getOrderByFields = (m: Model) => {
  const fields: string[] = []
  Object.entries(m.rawAttributes).forEach(([f, a]) => {
    if (f.indexOf('_') >= 0) {
      throw new Error(`Invalid character _ in ${m.name}.${f}`)
    }
    const t = getFieldType(f, (a.type as AbstractDataType).key)
    if (t === 'Json') {
      return
    }
    fields.push(`${f}_asc`, `${f}_desc`)
  })
  Object.entries(m.$associations).forEach(e => {
    const [type, arr] = e as [AssociationTypes, Association[]]
    if (type.endsWith('Many')) {
      arr.forEach(a0 => {
        const a = a0 as BelongsToMany | HasMany
        fields.push(`${a.as}_count_asc`, `${a.as}_count_desc`)
      })
    } else {
      arr.forEach(a0 => {
        const a = a0 as BelongsTo | HasOne
        Object.keys(a.to.rawAttributes).forEach(f => {
          fields.push(`${a.as}_${f}_asc`, `${a.as}_${f}_desc`)
        })
      })
    }
  })
  return fields
}

export type ParseOrderBy = Pick<RawSqlOrderBy, 'as' | 'by' | 'direction'>
export const parseOrderBy = (o: string): ParseOrderBy | undefined => {
  if (!o || typeof o !== 'string') {
    return
  }
  const parts = o.split('_')
  const as = parts.length === 3 ? parts[0] : undefined
  return {
    as,
    by: parts[as ? 1 : 0],
    direction: parts[as ? 2 : 1] as any,
  }
}
