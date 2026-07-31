import { describe, expect, it, vi } from 'vitest'

import { logging } from '#/db/logging'

describe('logging', () => {
  it('returns undefined when logging is disabled', () => {
    expect(
      logging('sqlite', {
        logging: false,
      }),
    ).toBeUndefined()
  })

  it('returns undefined for an unsupported dialect', () => {
    expect(
      logging('mongodb', {
        logging: true,
      }),
    ).toBeUndefined()
  })

  it('logs formatted sql for a supported dialect', () => {
    const debug = vi.fn()
    const fn = logging('sqlite', {
      logging: true,
      log: {
        debug,
      } as any,
    })
    expect(fn).toBeTypeOf('function')

    fn!(
      "Executing (default): SELECT * FROM Person WHERE name = 'Olivia Dunham'",
    )

    expect(debug).toHaveBeenCalledTimes(1)
    expect(debug.mock.calls[0][0]).toBe('raw sql:')
    expect(debug.mock.calls[0][1]).toContain('SELECT')
  })

  it('includes the execution time in the label', () => {
    const debug = vi.fn()
    const fn = logging('sqlite', {
      logging: true,
      log: {
        debug,
      } as any,
    })

    fn!('Executing (default): SELECT * FROM Case', 42)

    expect(debug.mock.calls[0][0]).toBe('raw sql 42ms:')
  })

  it('ignores queries that do not match the "Executing" prefix', () => {
    const debug = vi.fn()
    const fn = logging('sqlite', {
      logging: true,
      log: {
        debug,
      } as any,
    })

    fn!('PRAGMA INDEX_LIST(`Case`)')

    expect(debug).not.toHaveBeenCalled()
  })
})
