import { describe, expect, it } from 'vitest'

import { Op } from '#/db'
import { combineAnd } from '#/graphql/combine-and'

describe('combineAnd', () => {
  it('returns undefined when both sides are empty', () => {
    expect(combineAnd(undefined, undefined)).toBeUndefined()
  })

  it('returns the other side when one is empty', () => {
    const w = {
      agentId: '1',
    }
    expect(combineAnd(w, undefined)).toBe(w)
    expect(combineAnd(undefined, w)).toBe(w)
  })

  it('combines two plain wheres under a new Op.and on w1', () => {
    const w1 = {
      agentId: '1',
    }
    const w2 = {
      title: 'The Cortexiphan Anomaly',
    }
    const result = combineAnd(w1, w2)
    expect(result).toBe(w1)
    expect((result as any)[Op.and]).toEqual([w2])
  })

  it('appends to an existing Op.and array on w1', () => {
    const w1 = {
      agentId: '1',
      [Op.and]: [
        {
          resolved: true,
        },
      ],
    }
    const w2 = {
      title: 'The Cortexiphan Anomaly',
    }
    const result = combineAnd(w1, w2)
    expect(result).toBe(w1)
    expect((result as any)[Op.and]).toEqual([
      {
        resolved: true,
      },
      w2,
    ])
  })

  it('turns a non-array existing Op.and on w1 into an array', () => {
    const w1 = {
      agentId: '1',
      [Op.and]: {
        resolved: true,
      },
    }
    const w2 = {
      title: 'The Cortexiphan Anomaly',
    }
    const result = combineAnd(w1, w2)
    expect(result).toBe(w1)
    expect((result as any)[Op.and]).toEqual([
      {
        resolved: true,
      },
      w2,
    ])
  })

  it('appends to an existing Op.and array on w2 when w1 has none', () => {
    const w1 = {
      agentId: '1',
    }
    const w2 = {
      title: 'The Cortexiphan Anomaly',
      [Op.and]: [
        {
          severity: 9,
        },
      ],
    }
    const result = combineAnd(w1, w2)
    expect(result).toBe(w2)
    expect((result as any)[Op.and]).toEqual([
      {
        severity: 9,
      },
      w1,
    ])
  })
})
