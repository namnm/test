type Level = 'debug' | 'info' | 'warn' | 'error'

// minimal logger interface so this package has no dependency on any
// specific logging implementation, works for nodejs, react native or browser
export type SimpleLog = {
  [k in Level]: (msg: string, condition?: unknown) => void
}
