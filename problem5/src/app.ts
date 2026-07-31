import { altairExpress } from 'altair-express-middleware'
import express from 'express'

import { expressErrHandler } from '@/handlers/error-handler'
import { graphqlHandler } from '@/handlers/graphql-handler'

export const app = express()
app.use(express.json())
app.use(expressErrHandler)

app.post('/api/graphql', graphqlHandler)
app.use(
  '/api/altair',
  altairExpress({
    endpointURL: '/api/graphql',
  }),
)
