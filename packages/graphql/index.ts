import type { GraphQLResolveInfo } from 'graphql'
import { set } from 'lodash'

import type { Db } from '#/db/db'
import type { Model } from '#/db/model'
import type { JmById, JmCtx } from '#/db/raw-sql-paginate'
import { addScalars } from '#/graphql/add-scalars'
import { build } from '#/graphql/build'
import type { CreateChainType } from '#/graphql/chain'
import { createChain } from '#/graphql/chain'
import type { InitSchema } from '#/graphql/init-schema'
import { initSchema } from '#/graphql/init-schema'
import type { InitSchemaCount } from '#/graphql/init-schema-count'
import { initSchemaCount } from '#/graphql/init-schema-count'
import type { InitSchemaCreate } from '#/graphql/init-schema-create'
import { initSchemaCreate } from '#/graphql/init-schema-create'
import type { InitSchemaDelete } from '#/graphql/init-schema-delete'
import { initSchemaDelete } from '#/graphql/init-schema-delete'
import type { InitSchemaDetail } from '#/graphql/init-schema-detail'
import { initSchemaDetail } from '#/graphql/init-schema-detail'
import type { InitSchemaSearch } from '#/graphql/init-schema-search'
import { initSchemaSearch } from '#/graphql/init-schema-search'
import type { InitSchemaUpdate } from '#/graphql/init-schema-update'
import { initSchemaUpdate } from '#/graphql/init-schema-update'
import { jm } from '#/graphql/jm'
import type { JmOption } from '#/graphql/jm-option'
import type { Filter } from '#/graphql/parse-filter'
import { parseFilter } from '#/graphql/parse-filter'

export class GraphqlSchemaBuilder<T = any> {
  private defs: string[] = []
  private jms: JmOption[] = []
  private fns: any[] = []

  constructor(private db: Db) {
    addScalars(this)
  }

  resolver = (k: string, fn: any) => {
    this.fns.push(set({}, k, fn))
  }

  addSchema = <R = any>(type: CreateChainType, name: string) =>
    createChain<T, R>(this.defs, this.jms, this.fns, type, name)

  initSchema = <M extends Model, C extends InitSchema>(m: M, c?: C) =>
    initSchema(this, m, c)
  initSchemaCreate = <M extends Model, C extends InitSchemaCreate>(
    m: M,
    c?: C,
  ) => initSchemaCreate(this, m, c)
  initSchemaSearch = <M extends Model, C extends InitSchemaSearch>(
    m: M,
    c?: C,
  ) => initSchemaSearch(this, m, c)
  initSchemaCount = <M extends Model, C extends InitSchemaCount>(m: M, c?: C) =>
    initSchemaCount(this, m, c)
  initSchemaDetail = <M extends Model, C extends InitSchemaDetail>(
    m: M,
    c?: C,
  ) => initSchemaDetail(this, m, c)
  initSchemaUpdate = <M extends Model, C extends InitSchemaUpdate>(
    m: M,
    c?: C,
  ) => initSchemaUpdate(this, m, c)
  initSchemaDelete = <M extends Model, C extends InitSchemaDelete>(
    m: M,
    c?: C,
  ) => initSchemaDelete(this, m, c)

  parseFilter = (m: Model, filter?: Filter) => parseFilter(m, filter)

  jm = (info: GraphQLResolveInfo, ctx?: JmCtx) => jm(this.db, info, ctx)
  jmWhereById = (jmTbl: string, args: any, ctx?: JmCtx) => {
    const c = ctx as JmById | undefined
    const id = typeof c?.id === 'string' ? c.id : args.id
    if (!id) {
      throw new Error('Empty id in jmWhereById')
    }
    return this.db.rawSqlWhere(jmTbl, {
      id,
    })
  }

  build = () => build(this.defs, this.jms, this.fns)
}

export * from 'graphql'
