import type { JmCtx } from '#/db/raw-sql-paginate'

export type JmNode = {
  children: {
    type: string
    fieldName: string
    as: string
  }[]
}

// main query: sqlTable, uniqueKey, where
// join: sqlTable, fields.sqlJoin
export type JmOption = {
  sqlTable?: string
  uniqueKey?: string | string[]
  fields?: {
    [k: string]: {
      sqlJoin?: (
        parentTbl: string,
        childTbl: string,
        args: any,
        ctx: JmCtx,
        node: JmNode,
      ) => string
      sqlExpr?: (
        parentTbl: string,
        args: any,
        ctx: JmCtx,
        node: JmNode,
      ) => string
      where?: Where
      sqlDeps?: string[]
      ignoreTable?: boolean
    }
  }
  where?: Where
}
type Where = (jmTbl: string, args: any, ctx: JmCtx, node: JmNode) => string
