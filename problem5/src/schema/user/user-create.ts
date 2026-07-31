import { models, sb } from '@/schema/db'
import type { UserCreate } from '@/schema/user/user-model'

type Args = {
  data: UserCreate
}

sb.initSchemaCreate(models.User).res(async (parent, args: Args, ctx, info) => {
  // user create
  const user = await models.User.xCreate(args.data)
  return user.id
})
