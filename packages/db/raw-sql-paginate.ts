import type { Db } from '#/db/db'
import type { Model } from '#/db/model'
import type { RawSqlOrderBy } from '#/db/raw-sql-order-by'

export type JmOrderBy<M extends Model> = Pick<RawSqlOrderBy, 'direction'> & {
  by: M['$K']
}
export type JmSearch<M extends Model> = JmExtra &
  Partial<{
    where: M['$W']
    order: (M['$K'] | JmOrderBy<M>)[]
  }>
export type JmById = JmExtra & {
  id: string
}
export type JmCtx = JmSearch<any> | JmById
type JmExtra = {
  jmExtra?: {
    [k: string]: unknown
  }
  customResolver?: boolean
}

export type RawSqlPagination = {
  tbl: string
  where?: object
  order: RawSqlOrderBy[]
  page?: Pagination
}
export type Pagination = {
  limit?: number
  offset?: number
}

export const rawSqlPaginate = (db: Db, opt: RawSqlPagination) => {
  const { tbl, where, order, page = {} } = opt
  let { limit, offset } = page
  if (!limit && limit !== 0) {
    limit = 100
  } else if (limit > 1000) {
    limit = 1000
  }
  if (!offset) {
    offset = 0
  }
  const w = db.rawSqlWhere(tbl, where)
  const p = `ORDER BY ${db.rawOrderBy(order)} LIMIT ${limit} OFFSET ${offset}`
  return `${w} ${p}`
}
