import type { Options } from '#/db'
import type { Db } from '#/db/db'
import { prepareAssociations } from '#/db/prepare-associations'
import { rawSqlOrderBy } from '#/db/raw-sql-order-by'
import { rawSqlPaginate } from '#/db/raw-sql-paginate'
import { rawSqlQuote } from '#/db/raw-sql-quote'
import { rawSqlSelect } from '#/db/raw-sql-select'
import { rawSqlUnquote } from '#/db/raw-sql-unquote'
import { rawSqlWhere } from '#/db/raw-sql-where'
import { xDefine } from '#/db/x-define'

export const extendDb = (S: any, db: Db, options: Options) => {
  // override
  db.$options = options
  db.xDefine = (...args) => xDefine(S, db, ...args)

  // prepare associations
  // must require all models before calling this
  db.prepareAssociations = () => prepareAssociations(db)

  // raw sql build select
  db.rawSqlSelect = (...args) => rawSqlSelect(db, ...args)
  db.rawSqlSelectLiteral = (...args) =>
    db.literal(`(${rawSqlSelect(db, ...args)})`)
  // raw sql build where
  db.rawSqlWhere = (...args) => rawSqlWhere(db, ...args)
  // raw sql build where with order by, offset, limit
  db.rawSqlPaginate = (...args) => rawSqlPaginate(db, ...args)
  // raw sql build order by
  db.rawOrderBy = (...args) => rawSqlOrderBy(db, ...args)
  // raw sql quote identifiers
  db.q = (...args) => rawSqlQuote(db, ...args)
  db.qLiteral = (...args) => db.literal(db.q(...args))
  // raw sql unquote identifiers
  db.uq = (...args) => rawSqlUnquote(...args)

  // syntax highlight
  db.sql = String.raw

  // log
  db.$log = options.log
}
