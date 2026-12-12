import type { ErrorRequestHandler } from 'express'
import { AppError } from '../errors/AppError.js'
import { HttpError } from '../utils/httpError.js'
import { toDatabaseError } from '../utils/prismaError.js'
import { sendResponse } from '../utils/sendResponse.js'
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

  if (error instanceof AppError) {
    return sendResponse(res, error.message, error.statusCode, undefined, false)
  }

  if (error instanceof HttpError) {
    return sendResponse(res, error.message, error.status, undefined, false)
  }

  const databaseError = toDatabaseError(error)

  if (databaseError) {
    logger.error(
      `Database error: ${error instanceof Error ? error.message : error}`
    )
    return sendResponse(
      res,
      databaseError.message,
      databaseError.status,
      undefined,
      false
    )
  }

  logger.error(
    `Unhandled error: ${error instanceof Error ? error.message : error}`
  )
  return sendResponse(res, 'Internal server error', 500, undefined, false)
}
