export type { Optional, PickByValue } from 'utility-types'

type Primitive = Date | Function

export type DeepMerge<T> = {} & {
  [k in keyof T]: T[k] extends Primitive
    ? T[k]
    : T[k] extends Array<infer U>
      ? Array<DeepMerge<U>>
      : T[k] extends object
        ? DeepMerge<T[k]>
        : T[k]
}
