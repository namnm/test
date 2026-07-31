import type { NextFunction, Request, Response } from 'express'

import { ClientError } from '#/utils/client-error'

export class Error404 extends ClientError {
  code = 404
  constructor(detail?: string) {
    super('Not Found', detail || 'The requested resource does not exist')
  }
}

export const expressErrHandler = (
  err: ClientError,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!err) {
    err = new Error404()
  } else if (!err.isClientError) {
    console.error(err)
    err = new ClientError('An error occurred', err)
  }
  res.status(err.code).json(err.json())
}
