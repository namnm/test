import { models, sb } from '@/schema/db'
import type { CountArgs } from '#/graphql/init-schema-count'
import type { SearchArgs } from '#/graphql/init-schema-search'

sb.initSchemaSearch(models.User).res(
  async (parent, args: SearchArgs, ctx, info) => {
    // user search
  },
)

sb.initSchemaCount(models.User).res(
  async (parent, args: CountArgs, ctx, info) => {
    // user count
  },
)
