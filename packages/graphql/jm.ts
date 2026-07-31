import type { GraphQLResolveInfo } from 'graphql'
import joinMonster from 'join-monster'

import { QueryTypes } from '#/db'
import type { Db } from '#/db/db'
import type { JmCtx } from '#/db/raw-sql-paginate'

const dialectsToJm = {
  mysql: 'mysql' as const,
  mariadb: 'mariadb' as const,
  sqlite: 'sqlite3' as const,
  postgres: 'pg' as const,
  // sequelize doesn't support oracle
  // join-monster doesn't support mssql
}

export const jm = (
  db: Db,
  info: GraphQLResolveInfo,
  ctx: JmCtx = {},
): Promise<unknown> => {
  const f = info.fieldName
  if (!info.parentType.getFields()[f].extensions.joinMonster?.where) {
    throw new Error(`Missing jm where for ${info.parentType.name}.${f}`)
  }
  const dialect = dialectsToJm[db.getDialect() as keyof typeof dialectsToJm]
  return joinMonster(
    info,
    ctx,
    (sql: string) =>
      db.query(sql, {
        type: QueryTypes.SELECT,
      }),
    {
      dialect,
      minify: true,
    },
  )
}
