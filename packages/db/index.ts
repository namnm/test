import type { Options as SequelizeOptions } from 'sequelize'
import S, { Sequelize } from 'sequelize'

import type { Db, Options as PrivateOptions } from '#/db/db'
import { extendDb } from '#/db/extend-db'
import { logging } from '#/db/logging'
import type { SimpleLog } from '#/utils/simple-log'

export * from 'sequelize'

const supportedDialects = ['mysql', 'mariadb', 'sqlite', 'postgres']

export type Options = PrivateOptions &
  SequelizeOptions & {
    logging?: boolean
    benchmark?: boolean
    log?: SimpleLog
  }

export const createNodejsDb = (uri: string, options: Options = {}) => {
  const dialect = uri.split(':')[0]
  if (!supportedDialects.includes(dialect)) {
    throw new Error(`Dialect ${dialect} is not supported`)
  }
  const sequelizeOptions = {
    ...options,
    define: {
      freezeTableName: true,
      timestamps: true,
      updatedAt: false,
      paranoid: false,
    },
    logging: logging(dialect, options),
    benchmark: options.benchmark,
  }
  const db = (
    dialect === 'sqlite' && uri.endsWith(':memory:')
      ? new Sequelize({
          ...sequelizeOptions,
          dialect,
          storage: ':memory:',
        })
      : new Sequelize(uri, sequelizeOptions)
  ) as Db
  extendDb(S, db, options)
  return db
}
