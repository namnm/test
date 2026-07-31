import { ulid } from 'ulidx'

import type { Db } from '#/db/db'
import { extendModel } from '#/db/extend-model'
import type { Attributes, Model } from '#/db/model'

export const xDefine = <T extends Attributes>(
  S: any,
  db: Db,
  name: string,
  attrs: T,
) => {
  Object.assign(attrs, {
    id: {
      type: 'STRING',
      primaryKey: true,
      defaultValue: ulid,
    },
  })
  Object.entries(attrs).forEach(([k, a]) => {
    if (!a.allowNull) {
      a.allowNull = false
    }
    if (
      a.allowNull &&
      !k.endsWith('Id') &&
      !(a.type === 'DATE' || a.type === 'JSON') &&
      !db.$options?.ignoreAllowNull
    ) {
      db.$log?.warn(
        `Found allowNull=true in ${name}.${k} type=${a.type}, only allow null in id/date/json`,
      )
    }
    a.type = S.DataTypes[a.type] as any
  })
  const m = db.define(name, attrs) as any
  extendModel(S, m)
  return m as Model<T>
}
