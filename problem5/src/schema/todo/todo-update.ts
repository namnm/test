import { models, sb } from '@/schema/db'
import type { TodoUpdate } from '@/schema/todo/todo-model'

type Args = {
  id: string
  data: TodoUpdate
}

sb.initSchemaUpdate(models.Todo).res(async (parent, args: Args, ctx, info) => {
  // todo udpate
  await models.Todo.xUpdateById(args.id, args.data)
})
