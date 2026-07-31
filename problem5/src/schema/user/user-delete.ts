import { models, sb } from '@/schema/db'

type Args = {
  id: string
}

sb.initSchemaDelete(models.User).res(async (parent, args: Args, ctx, info) => {
  // user delete
  await models.User.xDestroyById(args.id)
})
