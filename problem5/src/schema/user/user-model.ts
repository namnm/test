import type { Models } from '@/schema/db'
import { db } from '@/schema/db'

export type UserModel = typeof UserModel
export type User = UserModel['$M']
export type UserCol = UserModel['$K']
export type UserCreate = UserModel['$C']
export type UserUpdate = UserModel['$U']
export type UserWhere = UserModel['$W']

const UserModel = db.xDefine('User', {
  name: {
    type: 'STRING',
  },
  email: {
    type: 'STRING',
  },
})

UserModel.associationsOptions = (models: Models) => ({
  hasMany: [
    {
      to: models.Todo,
    },
  ],
})
