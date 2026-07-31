import type { GraphQLFieldResolver } from 'graphql'

import type { Model } from '#/db/model'
import type { GraphqlSchemaBuilder } from '#/graphql'
import { combineAnd } from '#/graphql/combine-and'
import { getFilterName } from '#/graphql/get-filter-fields'
import type { SearchArgs } from '#/graphql/init-schema-search'
import type { InitSchemaConfig } from '#/graphql/parse-fields'
import { parseObjectFields } from '#/graphql/parse-fields'

export type CountArgs = Pick<SearchArgs, 'filter'>
export type InitSchemaCount = Pick<InitSchemaConfig, 'name' | 'virtual'>

export const initSchemaCount = <T, M extends Model, C extends InitSchemaCount>(
  sb: GraphqlSchemaBuilder<T>,
  m: M,
  c?: C,
) => {
  const name = c?.name || `count${m.name}`
  const filterName = getFilterName(m)
  const fields = parseObjectFields({
    ...c?.virtual,
    filter: filterName,
  })
  const chain = sb
    .addSchema<M['$W'] | void>('query', name)
    .def(`(${fields.join(',')}): Int!`)
  const originalResolve = chain.res
  chain.res = fn => {
    const overrideFn: GraphQLFieldResolver<any, any> = async (
      parent,
      args,
      ctx,
      info,
    ) => {
      const w1 = sb.parseFilter(m, args.filter)
      const w2 = await fn(parent, args, ctx, info)
      const where = combineAnd(w1, w2 as any)
      return m.xCount(where as any) as any
    }
    originalResolve(overrideFn as any)
  }
  return chain
}
