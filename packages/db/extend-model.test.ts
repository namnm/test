import { beforeEach, describe, expect, it } from 'vitest'

import { createNodejsDb } from '#/db'
import type { Db } from '#/db/db'
import type { Model } from '#/db/model'

describe('extendModel (x* crud helpers)', () => {
  let db: Db
  let Case: Model

  beforeEach(async () => {
    db = createNodejsDb('sqlite::memory:')
    Case = db.xDefine('Case', {
      title: {
        type: 'STRING',
      },
      resolved: {
        type: 'BOOLEAN',
        defaultValue: false,
      },
    })
    await db.sync()
  })

  it('xCreate assigns an id and returns a plain object', async () => {
    const c = await Case.xCreate({
      title: 'The Cortexiphan Anomaly',
    } as any)
    expect(c.id).toBeTypeOf('string')
    expect(c.title).toBe('The Cortexiphan Anomaly')
    expect(c.resolved).toBe(false)
  })

  it('xBulkCreate assigns ids to every record', async () => {
    const created = await Case.xBulkCreate([
      {
        title: 'The Cortexiphan Anomaly',
      },
      {
        title: 'Massive Dynamic Containment Breach',
      },
    ] as any)
    expect(created).toHaveLength(2)
    created.forEach(c => expect(c.id).toBeTypeOf('string'))
  })

  it('xFind / xFindBy / xFindById', async () => {
    const anomaly = await Case.xCreate({
      title: 'The Cortexiphan Anomaly',
    } as any)
    await Case.xCreate({
      title: 'The Amber Protocol',
    } as any)

    expect(await Case.xFind()).toHaveLength(2)
    expect(await Case.xFindBy('title', 'The Cortexiphan Anomaly')).toEqual([
      anomaly,
    ])
    expect(await Case.xFindById([anomaly.id])).toEqual([anomaly])
  })

  it('xFind1 / xFind1By / xFind1ById return undefined when missing', async () => {
    expect(
      await Case.xFind1({
        title: 'missing',
      } as any),
    ).toBeUndefined()
    expect(await Case.xFind1By('title', 'missing')).toBeUndefined()
    expect(await Case.xFind1ById('missing-id')).toBeUndefined()
  })

  it('xMustFind1 throws a ClientError when missing', async () => {
    await expect(
      Case.xMustFind1({
        title: 'missing',
      } as any),
    ).rejects.toThrow('Data not found')
  })

  it('xExists / xMustExists', async () => {
    const anomaly = await Case.xCreate({
      title: 'The Cortexiphan Anomaly',
    } as any)
    expect(await Case.xExistsById(anomaly.id)).toBe(true)
    expect(await Case.xExistsById('missing')).toBe(false)
    await expect(Case.xMustExistsById('missing')).rejects.toThrow(
      'Data not found',
    )
  })

  it('xCount / xCountBy / xCountById', async () => {
    const anomaly = await Case.xCreate({
      title: 'The Cortexiphan Anomaly',
      resolved: true,
    } as any)
    await Case.xCreate({
      title: 'Massive Dynamic Containment Breach',
      resolved: true,
    } as any)
    await Case.xCreate({
      title: 'The Amber Protocol',
      resolved: false,
    } as any)

    expect(await Case.xCount()).toBe(3)
    expect(await Case.xCountBy('resolved', true as any)).toBe(2)
    expect(await Case.xCountById([anomaly.id])).toBe(1)
  })

  it('xUpdate / xUpdateById', async () => {
    const anomaly = await Case.xCreate({
      title: 'The Cortexiphan Anomaly',
      resolved: false,
    } as any)
    const affected = await Case.xUpdateById(anomaly.id, {
      resolved: true,
    } as any)
    expect(affected).toBe(1)
    const updated = await Case.xFind1ById(anomaly.id)
    expect(updated?.resolved).toBe(true)
  })

  it('xDestroy / xDestroyById', async () => {
    const anomaly = await Case.xCreate({
      title: 'The Cortexiphan Anomaly',
    } as any)
    const affected = await Case.xDestroyById(anomaly.id)
    expect(affected).toBe(1)
    expect(await Case.xExistsById(anomaly.id)).toBe(false)
  })

  it('mustBuildWhereBy throws on empty value', () => {
    expect(() => Case.xFindBy('title', undefined as any)).toThrow(
      'Empty value in where by title',
    )
  })

  it('xBulkUpsert creates new records and updates existing ones by key', async () => {
    const anomaly = await Case.xCreate({
      title: 'The Cortexiphan Anomaly',
      resolved: false,
    } as any)

    const upserted = await Case.xBulkUpsert(
      [
        {
          title: 'The Cortexiphan Anomaly',
          resolved: true,
        },
        {
          title: 'The Amber Protocol',
          resolved: false,
        },
      ] as any,
      {
        keys: ['title'],
        updateOnDuplicate: true,
      },
    )

    expect(upserted).toHaveLength(2)
    const byTitle = Object.fromEntries(upserted.map(u => [u.title, u]))
    expect(byTitle['The Cortexiphan Anomaly'].id).toBe(anomaly.id)
    expect(byTitle['The Cortexiphan Anomaly'].resolved).toBe(true)
    expect(byTitle['The Amber Protocol'].id).not.toBe(anomaly.id)
  })

  it('xSum sums a numeric column', async () => {
    const Person = db.xDefine('Person', {
      casesSolved: {
        type: 'INTEGER',
      },
    })
    await db.sync()
    await Person.xCreate({
      casesSolved: 25,
    } as any)
    await Person.xCreate({
      casesSolved: 20,
    } as any)
    expect(await Person.xSum('casesSolved' as any)).toBe(45)
  })
})
