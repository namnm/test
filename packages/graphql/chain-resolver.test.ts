import { set } from 'lodash'
import { describe, expect, it } from 'vitest'

import { chainResolver } from '#/graphql/chain-resolver'

describe('chainResolver', () => {
  it('pushes a nested resolver keyed by name.field', () => {
    const fns: any[] = []
    const fn = () => 'The Cortexiphan Anomaly'
    chainResolver(fns, 'type', 'Case', 'title', fn)
    expect(fns).toEqual([set({}, 'Case.title', fn)])
  })

  it('pushes a top-level resolver keyed by name when there is no field', () => {
    const fns: any[] = []
    const fn = () => 'hello'
    chainResolver(fns, 'scalar', 'Json', '', fn)
    expect(fns).toEqual([set({}, 'Json', fn)])
  })
})
