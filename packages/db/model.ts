import type {
  FindOptions,
  Model as SequelizeModel,
  ModelAttributeColumnOptions,
  ModelStatic,
} from 'sequelize'

import type { Associations, AssociationsOptions } from '#/db/associations'
import type { Db } from '#/db/db'
import type { DeepMerge, Optional, PickByValue } from '#/utils/ts-utils'

export type Model<
  T extends Attributes = any,
  M extends {} = ModelType<T>,
  C extends {} = CreateType<T>,
  F = Omit<FindOptions<M>, 'where'>,
  W = WhereOptions<M>,
  K = Exclude<keyof M, number | symbol>,
  BUO = Partial<{ keys: K[]; updateOnDuplicate: boolean }>,
> = ModelStatic<SequelizeModel<M, C>> & {
  sequelize: Db

  // --------------------------------------------------------------------------
  // extra configs to automatically generate graphql typedef and jm options

  associationsOptions?: (models: any) => AssociationsOptions
  associationsIgnore?: true | string[]
  $associations: Associations

  // --------------------------------------------------------------------------
  // extra CRUD sequelize implementations with convenient options
  // return values are called automatically with toJSON()

  xFind(where?: W, options?: F): Promise<M[]>
  xFindBy(k: K, v: unknown | unknown[]): Promise<M[]>
  xFindById(id: string[]): Promise<M[]>

  xFind1(where?: W): Promise<M | undefined>
  xFind1By(k: K, v: unknown | unknown[]): Promise<M | undefined>
  xFind1ById(id: string): Promise<M | undefined>

  xMustFind1(where?: W): Promise<M>
  xMustFind1By(k: K, v: unknown | unknown[]): Promise<M>
  xMustFind1ById(id: string): Promise<M>

  xCreate(record: C): Promise<M>
  xBulkCreate(records: C[]): Promise<M[]>
  xBulkUpsert(records: C[], options?: BUO): Promise<M[]>

  xExists(where?: W): Promise<boolean>
  xExistsBy(k: K, v: unknown | unknown[]): Promise<boolean>
  xExistsById(id: string | string[]): Promise<boolean>

  xMustExists(where?: W): Promise<void>
  xMustExistsBy(k: K, v: unknown | unknown[]): Promise<void>
  xMustExistsById(id: string | string[]): Promise<void>

  xUpdate(where: W, data: Partial<C>): Promise<number>
  xUpdateBy(k: K, v: unknown | unknown[], data: Partial<C>): Promise<number>
  xUpdateById(id: string | string[], data: Partial<C>): Promise<number>

  xDestroy(where?: W): Promise<number>
  xDestroyBy(k: K, v: unknown | unknown[]): Promise<number>
  xDestroyById(id: string | string[]): Promise<number>

  xCount(where?: W): Promise<number>
  xCountBy(k: K, v: unknown | unknown[]): Promise<number>
  xCountById(ids: string[]): Promise<number>
  xSum(colName: keyof PickByValue<M, number>, where?: W): Promise<number>

  // --------------------------------------------------------------------------
  // to extract typings from model
  $M: M
  $K: K
  $C: C
  $U: Partial<Omit<C, 'id'>>
  $W: W
}

export type Models = {
  [k: string]: Model
}

export type Attributes = {
  [k: string]: Attribute
}
type Attribute = Omit<ModelAttributeColumnOptions, 'type'> & {
  type: 'BOOLEAN' | 'INTEGER' | 'FLOAT' | 'STRING' | 'TEXT' | 'DATE' | 'JSON'
  tsType?: any
}

export type ModelType<T> = DeepMerge<
  {
    [k in keyof T]: AttributeType<T[k]>
  } & BaseModel
>
export type CreateType<T> = DeepMerge<
  Optional<
    {
      [k in keyof T]: AttributeType<T[k]> | object
    },
    {
      [K in keyof T]: T[K] extends { autoIncrement: true }
        ? K
        : T[K] extends { defaultValue: any }
          ? K
          : T[K] extends { allowNull: boolean }
            ? K
            : never
    }[keyof T]
  > &
    Partial<BaseModel>
>

type AttributeType<T> = T extends { tsType: unknown }
  ? T['tsType']
  : T extends { type: unknown }
    ? | (T['type'] extends 'BOOLEAN'
          ? boolean
          : T['type'] extends 'INTEGER'
            ? number
            : T['type'] extends 'FLOAT'
              ? number
              : T['type'] extends 'STRING'
                ? string
                : T['type'] extends 'TEXT'
                  ? string
                  : T['type'] extends 'DATE'
                    ? Date
                    : T['type'] extends 'JSON'
                      ? object
                      : never)
      | (T extends { allowNull: boolean } ? null : never)
    : never

type BaseModel = {
  id: string
  createdAt: Date
}

type WhereOptions<T> = {
  [k in keyof T]?: T[k] | null | object
} & {
  [k: symbol]: object
}
