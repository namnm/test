import type { GraphQLFieldResolver } from 'graphql'

import type { Model } from '#/db/model'
import type { GraphqlSchemaBuilder } from '#/graphql'
import type { InitSchemaConfig } from '#/graphql/parse-fields'
import { parseObjectFields } from '#/graphql/parse-fields'

export type InitSchemaDelete = Pick<
  InitSchemaConfig,
  'name' | 'ignore' | 'virtual'
>

export const initSchemaDelete = <
  T,
  M extends Model,
  C extends InitSchemaDelete,
>(
  sb: GraphqlSchemaBuilder<T>,
  m: M,
  c?: C,
) => {
  const name = c?.name || `delete${m.name}`
  const f = parseObjectFields(c?.virtual)
  if (!c?.ignore) {
    f.push('id: ID!')
  }
  const vars = f.length ? `(${f.join(', ')})` : undefined
  // resolves with only `id` populated (the row is gone, so nothing else can
  // be fetched) - typed as the model itself so clients use the same type
  // they already query elsewhere, rather than a one-off delete-only type
  const chain = sb
    .addSchema<{ id: string } | void>('mutation', name)
    .def([vars, `${m.name}!`].filter(v => v).join(': '))
  const originalResolve = chain.res
  chain.res = fn => {
    const overrideFn: GraphQLFieldResolver<any, any> = async (
      parent,
      args,
      ctx,
      info,
    ) => {
      await fn(parent, args, ctx, info)
      return {
        id: args.id,
      }
    }
    originalResolve(overrideFn as any)
  }
  return chain
}
