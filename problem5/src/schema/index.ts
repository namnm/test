import requireDirectory from 'require-directory'

import { db, sb } from '@/schema/db'

// trigger import all models automatically to load the associations
requireDirectory(module, {
  extensions: ['ts'],
  include: /-model\.ts/,
})
db.prepareAssociations()

// trigger import all schema automatically
requireDirectory(module, {
  extensions: ['ts'],
})

export const { schema, rootValue } = sb.build()
