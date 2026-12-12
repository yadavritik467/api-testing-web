import type { Request, Response } from 'express'
import { rateLimit } from 'express-rate-limit'
import { sendResponse } from '../utils/sendResponse.js'

const tooManyRequests = (_req: Request, res: Response) =>
  sendResponse(
    res,
    'Too many requests, please try again later',
    429,
    undefined,
    false
  )

export const apiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: tooManyRequests,
})

export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: tooManyRequests,
})
