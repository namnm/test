declare module 'join-monster-graphql-tools-adapter' {
  import type { GraphQLSchema } from 'graphql'

  const jma: (schema: GraphQLSchema, jmOptions: object) => void
  export = jma
}
