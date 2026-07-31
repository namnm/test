import type { Db } from '#/db/db'
import { rawSqlSelect } from '#/db/raw-sql-select'

export const rawSqlWhere = (db: Db, tbl: string, where?: object) => {
  const w = rawSqlSelect(db, tbl, where)
  if (!w.includes('WHERE')) {
    return 'TRUE'
  }
  return w.replace(/^SELECT \* FROM [`"][^`"]+[`"] WHERE /i, '')
}
