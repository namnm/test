import type { GraphQLFieldResolver } from 'graphql'

import type { Model } from '#/db/model'
import type { RawSqlOrderBy } from '#/db/raw-sql-order-by'
import type { JmSearch, Pagination } from '#/db/raw-sql-paginate'
import type { GraphqlSchemaBuilder } from '#/graphql'
import { combineAnd } from '#/graphql/combine-and'
import { getFilterName } from '#/graphql/get-filter-fields'
import type { ParseOrderBy } from '#/graphql/get-order-by-fields'
import {
  getOrderByFields,
  getOrderByName,
  parseOrderBy,
} from '#/graphql/get-order-by-fields'
import type { JmNode } from '#/graphql/jm-option'
import type { InitSchemaConfig } from '#/graphql/parse-fields'
import { parseObjectFields } from '#/graphql/parse-fields'
import type { Filter } from '#/graphql/parse-filter'

export type SearchArgs = {
  filter?: Filter
  order?: string[]
  page?: Pagination
}
export type InitSchemaSearch = Pick<InitSchemaConfig, 'name' | 'virtual'>

export const initSchemaSearch = <
  T,
  M extends Model,
  C extends InitSchemaSearch,
>(
  sb: GraphqlSchemaBuilder<T>,
  m: M,
  c?: C,
) => {
  const name = c?.name || `search${m.name}`
  const filterName = getFilterName(m)
  const orderByName = getOrderByName(m)
  sb.addSchema('enum', orderByName).def(getOrderByFields(m))
  const fields = parseObjectFields({
    ...c?.virtual,
    filter: filterName,
    order: `[${orderByName}!]`,
    page: 'Pagination',
  })
  const chain = sb
    .addSchema<JmSearch<M> | void>('query', name)
    .def(`(${fields.join(',')}): [${m.name}!]!`)
    .jm({
      where: jmWhereSearch(sb, m),
    })
  const originalResolve = chain.res
  chain.res = fn => {
    const overrideFn: GraphQLFieldResolver<any, any> = async (
      parent,
      args,
      ctx,
      info,
    ) => {
      const search = await fn(parent, args, ctx, info)
      return sb.jm(info, search as any) as any
    }
    originalResolve(overrideFn as any)
  }
  return chain
}

export const jmWhereSearch =
  <M extends Model = any>(sb: GraphqlSchemaBuilder, m: M) =>
  (jmTbl: string, args: SearchArgs, ctx: JmSearch<M>, node: JmNode) => {
    const { filter, order, page } = args
    // where
    const w1 = sb.parseFilter(m, filter)
    const w2 = ctx.where
    const where = combineAnd(w1, w2)
    // order
    const fe: RawSqlOrderBy[] | undefined = order
      ?.map(o => parseOrderBy(o))
      .filter(o => o)
      .reduce<RawSqlOrderBy[]>((a, o) => {
        a.push({
          ...o,
          tbl: getOrderByTbl(m, o as ParseOrderBy, node) || jmTbl,
        } as RawSqlOrderBy)
        return a
      }, [])
    const be: RawSqlOrderBy[] | undefined = ctx.order?.map(b =>
      typeof b === 'string'
        ? {
            by: b,
            direction: 'asc' as const,
            tbl: jmTbl,
          }
        : {
            ...b,
            tbl: jmTbl,
          },
    )
    const de: RawSqlOrderBy[] = [
      {
        tbl: jmTbl,
        by: 'id',
        direction: 'desc' as const,
      },
    ]
    const rawOrderBy = fe || be || de
    // sql
    return m.sequelize.rawSqlPaginate({
      tbl: jmTbl,
      where,
      order: rawOrderBy,
      page,
    })
  }

const getOrderByTbl = (
  m: Model,
  o: ParseOrderBy,
  node: JmNode,
): string | undefined => {
  if (!o.as) {
    return
  }
  if (o.by === 'count') {
    const k = `${o.as}Count`
    const a = node.children.find(n => n.fieldName === k)
    if (!a) {
      throw new Error(
        `To use order by on an association count, must include that selection: ${k}`,
      )
    }
    return a.as
  }
  const a = node.children.find(n => n.type === 'table' && n.fieldName === o.as)
  if (!a) {
    throw new Error(
      `To use order by on an association field, must include at least 1 selection such as: ${o.as}{id}`,
    )
  }
  return a.as
}
