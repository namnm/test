import { models, sb } from '@/schema/db'
import type { UserUpdate } from '@/schema/user/user-model'

type Args = {
  id: string
  data: UserUpdate
}

sb.initSchemaUpdate(models.User).res(async (parent, args: Args, ctx, info) => {
  // user update
  await models.User.xUpdateById(args.id, args.data)
})
