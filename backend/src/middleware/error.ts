import type { ErrorRequestHandler } from 'express'
import { HttpError } from '../utils/httpError.js'
import logger from '../utils/logger.js'

export const errorHandler: ErrorRequestHandler = (
  error,
  _req,
  res,
  next
) => {
  if (res.headersSent) {
    return next(error)
  }

  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message })
  }

  logger.error(
    `Unhandled error: ${error instanceof Error ? error.message : error}`
  )
  return res.status(500).json({ message: 'Internal server error' })
}
