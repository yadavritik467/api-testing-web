import { Prisma } from '@prisma/client'
import { HttpError } from './httpError.js'

const KNOWN_ERRORS: Record<string, { status: number; message: string }> = {
  P2000: { status: 400, message: 'Value is too long for a field' },
  P2002: { status: 409, message: 'A record with these details already exists' },
  P2003: { status: 400, message: 'Invalid related record reference' },
  P2014: { status: 400, message: 'This change violates a required relation' },
  P2021: { status: 500, message: 'Database schema is not ready' },
  P2024: { status: 503, message: 'Database connection pool timed out' },
  P2025: { status: 404, message: 'Record not found' },
  P1001: { status: 503, message: 'Database is unavailable, please try again later' },
  P1002: { status: 503, message: 'Database connection timed out, please try again' },
}

export const toDatabaseError = (error: unknown) => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped = KNOWN_ERRORS[error.code]
    return mapped
      ? new HttpError(mapped.status, mapped.message)
      : new HttpError(500, 'Database request failed')
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    return new HttpError(400, 'Invalid data provided')
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    return new HttpError(503, 'Database is unavailable, please try again later')
  }

  return null
}
