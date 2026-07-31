import { describe, expect, it } from 'vitest'

import { ClientError } from '#/utils/client-error'

describe('ClientError', () => {
  it('defaults to code 500 and isClientError true', () => {
    const err = new ClientError('Character not found')
    expect(err.message).toBe('Character not found')
    expect(err.code).toBe(500)
    expect(err.isClientError).toBe(true)
    expect(err.detail).toBeUndefined()
    expect(err).toBeInstanceOf(Error)
  })

  it('captures detail from a string cause', () => {
    const err = new ClientError(
      'Character not found',
      'no record for Walternate',
    )
    expect(err.detail).toBe('no record for Walternate')
  })

  it('captures detail from an Error cause', () => {
    const cause = new Error('the bridge to the alternate universe is unstable')
    const err = new ClientError('Character not found', cause)
    expect(err.detail).toBe('the bridge to the alternate universe is unstable')
  })

  it('serializes to json with all fields', () => {
    const err = new ClientError('Bad Request', 'missing character name')
    err.code = 400
    err.extra = {
      field: 'name',
    }
    expect(err.json()).toEqual({
      error: 'Bad Request',
      isClientError: true,
      code: 400,
      detail: 'missing character name',
      extra: {
        field: 'name',
      },
    })
  })

  it('round-trips through fromJson', () => {
    const original = new ClientError('Bad Request', 'missing character name')
    original.code = 400
    original.extra = {
      field: 'name',
    }

    const restored = ClientError.fromJson(original.json())
    expect(restored).toBeInstanceOf(ClientError)
    expect(restored.message).toBe('Bad Request')
    expect(restored.code).toBe(400)
    expect(restored.detail).toBe('missing character name')
    expect(restored.extra).toEqual({
      field: 'name',
    })
    expect(restored.isClientError).toBe(true)
  })

  it('defaults isClientError/code when reconstructing a partial json', () => {
    const restored = ClientError.fromJson({
      error: 'Oops',
    })
    expect(restored.isClientError).toBe(false)
    expect(restored.code).toBe(500)
    expect(restored.detail).toBeUndefined()
  })
})
