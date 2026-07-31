import { models, sb } from '@/schema/db'
import type { TodoCreate } from '@/schema/todo/todo-model'

type Args = {
  data: TodoCreate
}

sb.initSchemaCreate(models.Todo).res(async (parent, args: Args, ctx, info) => {
  // todo create
  const todo = await models.Todo.xCreate(args.data)
  return todo.id
})
