import { dbUrl } from '@/config'
import type { TodoModel } from '@/schema/todo/todo-model'
import type { UserModel } from '@/schema/user/user-model'
import { createNodejsDb } from '#/db'
import { GraphqlSchemaBuilder } from '#/graphql'

export type Models = {
  Todo: TodoModel
  User: UserModel
}

export const db = createNodejsDb(dbUrl)
export const models = db.models as Models
export const sb = new GraphqlSchemaBuilder(db)
