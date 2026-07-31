import type express from 'express'
import { graphqlHTTP } from 'express-graphql'
import depthLimit from 'graphql-depth-limit'

import { rootValue, schema } from '@/schema'
import type { GraphQLError } from '#/graphql'
import type { ClientError } from '#/utils/client-error'

const h = (req: express.Request, res: express.Response) => ({
  schema,
  rootValue,
  graphiql: false,
  context: req,
  customFormatErrorFn: (err: GraphQLError) => {
    const e = err.toJSON()
    // hide server errors from client side
    // only expose client errors and details
    const err1 = err as any as ClientError | undefined
    const err2 = err.originalError as any as ClientError | undefined
    const d = err1?.isClientError ? err1 : err2
    if (!d?.isClientError) {
      return e
    }
    return {
      ...e,
      message: d.detail,
      extensions: {
        ...e.extensions,
        code: d.code,
        extra: d.extra,
      },
    }
  },
  validationRules: [depthLimit(5)],
})

export const graphqlHandler = graphqlHTTP(h as any)
