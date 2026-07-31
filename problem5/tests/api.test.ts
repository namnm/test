import type { ChildProcess } from 'node:child_process'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { jsonSafe } from '#/utils/json-safe'

describe('api', () => {
  it('creates a todo', async () => {
    const data = await ok(
      `mutation($title: String!) {
        createTodo(data: { title: $title }) { id title done }
      }`,
      {
        title: 'write tests',
      },
    )
    expect(data.createTodo).toMatchObject({
      title: 'write tests',
      done: false,
    })
    expect(data.createTodo.id).toBeTypeOf('string')
  })

  it('finds it via search', async () => {
    const data = await ok('query { searchTodo { id title done } }')
    expect(data.searchTodo).toContainEqual(
      expect.objectContaining({
        title: 'write tests',
        done: false,
      }),
    )
  })

  it('updates and fetches detail', async () => {
    const created = await ok(
      'mutation { createTodo(data: { title: "update me" }) { id } }',
    )
    const id = created.createTodo.id

    const updated = await ok(
      `mutation($id: ID!) {
        updateTodo(id: $id, data: { done: true }) { id title done }
      }`,
      {
        id,
      },
    )
    expect(updated.updateTodo).toMatchObject({
      id,
      title: 'update me',
      done: true,
    })

    const detail = await ok(
      'query($id: ID!) { detailTodo(id: $id) { id title done } }',
      {
        id,
      },
    )
    expect(detail.detailTodo).toMatchObject({
      id,
      done: true,
    })
  })

  it('counts todos', async () => {
    const data = await ok('query { countTodo }')
    expect(data.countTodo).toBeGreaterThanOrEqual(2)
  })

  it('deletes a todo', async () => {
    const created = await ok(
      'mutation { createTodo(data: { title: "delete me" }) { id } }',
    )
    const id = created.createTodo.id

    const deleted = await ok(
      'mutation($id: ID!) { deleteTodo(id: $id) { id } }',
      {
        id,
      },
    )
    expect(deleted.deleteTodo).toEqual({
      id,
    })

    const data = await ok('query { searchTodo { id } }')
    expect(data.searchTodo).not.toContainEqual(
      expect.objectContaining({
        id,
      }),
    )
  })

  it('rejects a request with no query', async () => {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: jsonSafe({}),
    })
    expect(res.status).toBe(400)
  })

  describe('advanced filter, order by and nested filter', () => {
    let aliceId: string
    let bobId: string

    beforeAll(async () => {
      const alice = await ok(
        'mutation { createUser(data: { name: "Alice", email: "alice@example.com" }) { id } }',
      )
      aliceId = alice.createUser.id
      const bob = await ok(
        'mutation { createUser(data: { name: "Bob", email: "bob@example.com" }) { id } }',
      )
      bobId = bob.createUser.id

      const seed = [
        {
          title: 'adv urgent report',
          priority: 3,
          userId: aliceId,
        },
        {
          title: 'adv urgent email',
          priority: 2,
          userId: aliceId,
        },
        {
          title: 'adv relaxed reading',
          priority: 1,
          userId: bobId,
        },
      ]
      for (const data of seed) {
        await ok(
          'mutation($data: CreateTodo!) { createTodo(data: $data) { id } }',
          {
            data,
          },
        )
      }
    })

    it('filters with title_like', async () => {
      const data = await ok(
        'query { searchTodo(filter: { title_like: "%urgent%" }) { title } }',
      )
      expect(data.searchTodo).toHaveLength(2)
      expect(data.searchTodo).toEqual(
        expect.arrayContaining([
          {
            title: 'adv urgent report',
          },
          {
            title: 'adv urgent email',
          },
        ]),
      )
    })

    it('filters with priority_gte and priority_lte', async () => {
      const data = await ok(
        `query {
          searchTodo(
            filter: { title_like: "adv%", priority_gte: 2, priority_lte: 3 }
          ) { title priority }
        }`,
      )
      expect(data.searchTodo).toEqual(
        expect.arrayContaining([
          {
            title: 'adv urgent report',
            priority: 3,
          },
          {
            title: 'adv urgent email',
            priority: 2,
          },
        ]),
      )
      expect(data.searchTodo).toHaveLength(2)
    })

    it('filters with priority_in', async () => {
      const data = await ok(
        `query {
          searchTodo(filter: { title_like: "adv%", priority_in: [1, 3] }) {
            title
          }
        }`,
      )
      expect(data.searchTodo).toEqual(
        expect.arrayContaining([
          {
            title: 'adv urgent report',
          },
          {
            title: 'adv relaxed reading',
          },
        ]),
      )
      expect(data.searchTodo).toHaveLength(2)
    })

    it('combines conditions with AND / OR', async () => {
      const data = await ok(
        `query {
          searchTodo(
            filter: {
              title_like: "adv%"
              OR: [{ priority: 3 }, { priority: 1 }]
            }
          ) { title }
        }`,
      )
      expect(data.searchTodo).toEqual(
        expect.arrayContaining([
          {
            title: 'adv urgent report',
          },
          {
            title: 'adv relaxed reading',
          },
        ]),
      )
      expect(data.searchTodo).toHaveLength(2)
    })

    it('orders by its own field', async () => {
      const data = await ok(
        `query {
          searchTodo(filter: { title_like: "adv%" }, order: [priority_asc]) {
            title
            priority
          }
        }`,
      )
      expect(data.searchTodo).toEqual([
        {
          title: 'adv relaxed reading',
          priority: 1,
        },
        {
          title: 'adv urgent email',
          priority: 2,
        },
        {
          title: 'adv urgent report',
          priority: 3,
        },
      ])
    })

    it('filters by a nested association (_some)', async () => {
      const data = await ok(
        `query {
          searchTodo(filter: { user_some: { name: "Alice" } }) {
            title
            user { name }
          }
        }`,
      )
      expect(data.searchTodo).toHaveLength(2)
      data.searchTodo.forEach((t: any) => expect(t.user.name).toBe('Alice'))
    })

    it('filters by a nested association the other way round (_some)', async () => {
      const data = await ok(
        `query($id: ID!) {
          searchUser(filter: { id: $id, todos_some: { priority_gte: 3 } }) {
            name
          }
        }`,
        {
          id: aliceId,
        },
      )
      expect(data.searchUser).toEqual([
        {
          name: 'Alice',
        },
      ])
    })

    it('excludes by a nested association (_none)', async () => {
      const data = await ok(
        `query {
          searchUser(filter: { todos_none: { title_like: "%urgent%" } }) {
            name
          }
        }`,
      )
      expect(data.searchUser).toEqual(
        expect.arrayContaining([
          {
            name: 'Bob',
          },
        ]),
      )
      expect(data.searchUser).not.toEqual(
        expect.arrayContaining([
          {
            name: 'Alice',
          },
        ]),
      )
    })

    it('orders by an association field', async () => {
      const data = await ok(
        `query {
          searchTodo(
            filter: { title_like: "adv%" }
            order: [user_name_asc, priority_desc]
          ) { title user { name } }
        }`,
      )
      expect(data.searchTodo.map((t: any) => t.user.name)).toEqual([
        'Alice',
        'Alice',
        'Bob',
      ])
    })

    it('orders by an association count', async () => {
      const data = await ok(
        'query { searchUser(order: [todos_count_desc]) { name todosCount } }',
      )
      expect(data.searchUser[0]).toMatchObject({
        name: 'Alice',
        todosCount: 2,
      })
    })
  })

  // --------------------------------------------------------------------------
  // Util to call api
  // --------------------------------------------------------------------------

  const endpoint = 'http://localhost:4000/api/graphql'

  const ok = async (query: string, variables?: object) => {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: jsonSafe({
        query,
        variables,
      }),
    })
    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.errors).toBeUndefined()
    return json.data
  }

  // --------------------------------------------------------------------------
  // Run the server to test integration
  // --------------------------------------------------------------------------

  let child: ChildProcess

  beforeAll(async () => {
    child = spawn(process.execPath, ['index.js'], {
      cwd: path.join(__dirname, '..'),
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    let stderr = ''
    child.stderr?.on('data', chunk => {
      stderr += chunk.toString()
    })

    await new Promise<void>((resolve, reject) => {
      const onData = (chunk: Buffer) => {
        if (chunk.toString().includes('listening')) {
          cleanup()
          resolve()
        }
      }
      const onErr = (err: Error) => {
        cleanup()
        reject(err)
      }
      const onExit = (code: number | null) => {
        cleanup()
        reject(new Error(`server exited early with code ${code}\n${stderr}`))
      }
      const cleanup = () => {
        child.stdout?.off('data', onData)
        child.off('error', onErr)
        child.off('exit', onExit)
      }
      child.stdout?.on('data', onData)
      child.once('error', onErr)
      child.once('exit', onExit)
    })
  }, 30000)

  afterAll(async () => {
    await new Promise<void>(resolve => {
      child.once('exit', () => resolve())
      child.kill()
      // don't let a stuck child hang the whole suite; force it and move on
      setTimeout(() => {
        child.kill('SIGKILL')
        resolve()
      }, 5000)
    })
  }, 10000)
})
