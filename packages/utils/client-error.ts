export type ClientErrorJson = {
  error: string
  isClientError?: boolean
  code?: number
  detail?: string
  extra?: unknown
}

export class ClientError extends Error {
  isClientError = true

  code = 500
  detail?: string
  extra?: unknown

  constructor(message: string, err?: Error | string) {
    super(message)
    if (err) {
      this.detail = err instanceof Error ? err.message : `${err}`
    }
  }

  static fromJson = (json: ClientErrorJson) => {
    const err = new ClientError(json.error)
    err.isClientError = json.isClientError || false
    err.code = json.code || 500
    err.detail = json.detail
    err.extra = json.extra
    return err
  }
  json = (): ClientErrorJson => ({
    error: this.message,
    isClientError: this.isClientError,
    code: this.code,
    detail: this.detail,
    extra: this.extra,
  })
}
