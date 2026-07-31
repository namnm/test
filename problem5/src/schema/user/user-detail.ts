import { models, sb } from '@/schema/db'

type Args = {
  id: string
}

sb.initSchemaDetail(models.User).res(async (parent, args: Args, ctx, info) => {
  // user detail
})
