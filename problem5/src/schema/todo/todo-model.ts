import type { Models } from '@/schema/db'
import { db } from '@/schema/db'

export type TodoModel = typeof TodoModel
export type Todo = TodoModel['$M']
export type TodoCol = TodoModel['$K']
export type TodoCreate = TodoModel['$C']
export type TodoUpdate = TodoModel['$U']
export type TodoWhere = TodoModel['$W']

const TodoModel = db.xDefine('Todo', {
  title: {
    type: 'STRING',
  },
  done: {
    type: 'BOOLEAN',
    defaultValue: false,
  },
  priority: {
    type: 'INTEGER',
    defaultValue: 0,
  },
  userId: {
    type: 'STRING',
    allowNull: true,
  },
})

TodoModel.associationsOptions = (models: Models) => ({
  belongsTo: [
    {
      to: models.User,
    },
  ],
})
