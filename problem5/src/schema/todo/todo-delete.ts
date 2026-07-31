import { models, sb } from '@/schema/db'

type Args = {
  id: string
}

sb.initSchemaDelete(models.Todo).res(async (parent, args: Args, ctx, info) => {
  // todo delete
  await models.Todo.xDestroyById(args.id)
})
