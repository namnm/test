import type { Sequelize } from 'sequelize'
import type { Literal } from 'sequelize/types/utils'

import type { Attributes, Model, Models } from '#/db/model'
import type { RawSqlOrderBy } from '#/db/raw-sql-order-by'
import type { RawSqlPagination } from '#/db/raw-sql-paginate'
import type { SimpleLog } from '#/utils/simple-log'

export type Options = {
  ignoreAllowNull?: boolean
  ignoreAllAssociations?: boolean
}

export type Db = Sequelize & {
  // override
  $options: Options
  models: Models
  xDefine<T extends Attributes = any>(name: string, attrs: T): Model<T>

  // prepare associations
  // must require all models before calling this
  prepareAssociations(): void

  // raw sql build select
  rawSqlSelect(tbl: string, where?: object): string
  rawSqlSelectLiteral(tbl: string, where?: object): Literal
  // raw sql build where
  rawSqlWhere(tbl: string, where?: object): string
  // raw sql build where with order by, offset, limit
  rawSqlPaginate(opt: RawSqlPagination): string
  // raw sql build order by
  rawOrderBy(arr: RawSqlOrderBy[]): string
  // raw sql quote identifiers
  q(...idens: string[]): string
  qLiteral(...idens: string[]): Literal
  // raw sql unquote identifiers
  uq(name: string): string

  // syntax highlight
  sql: (typeof String)['raw']

  $log?: SimpleLog
}
