import { models, sb } from '@/schema/db'
import type { CountArgs } from '#/graphql/init-schema-count'
import type { SearchArgs } from '#/graphql/init-schema-search'

sb.initSchemaSearch(models.Todo).res(
  async (parent, args: SearchArgs, ctx, info) => {
    // todo search
  },
)

sb.initSchemaCount(models.Todo).res(
  async (parent, args: CountArgs, ctx, info) => ({
    // todo count
  }),
)
