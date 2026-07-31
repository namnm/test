import { createRequire } from 'node:module'
import path from 'node:path'
import { defineConfig } from 'vitest/config'

const req = createRequire(__filename)

export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^#\//,
        replacement: `${path.resolve(__dirname, 'packages')}/`,
      },
      {
        find: /^@\//,
        replacement: `${path.resolve(__dirname, 'problem5/src')}/`,
      },
      // Fix join-monster resolves "graphql" via plain require() cjs.
      {
        find: /^graphql$/,
        replacement: req.resolve('graphql'),
      },
    ],
  },
})
