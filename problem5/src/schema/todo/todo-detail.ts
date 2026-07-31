import { models, sb } from '@/schema/db'

type Args = {
  id: string
}

sb.initSchemaDetail(models.Todo).res(async (parent, args: Args, ctx, info) => {
  // todo detail
})
