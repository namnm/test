import type { Db } from '#/db/db'

export const rawSqlQuote = (db: Db, ...idens: string[]) =>
  db
    .getQueryInterface()
    .quoteIdentifiers(idens.join('.').split('.').map(db.uq).join('.'))
