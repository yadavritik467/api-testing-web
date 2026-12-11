import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../db/db.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { HttpError } from '../utils/httpError.js'

const jwtSecret = process.env.JWT_SECRET ?? 'dev_secret_change_me'

export interface AuthUser {
  id: string
  name: string
  email: string
}

export const requireAuth = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization
    const token = header?.startsWith('Bearer ') ? header.slice(7) : null

    if (!token) {
      throw new HttpError(401, 'Authentication required')
    }

    let payload: { userId?: string; ver?: number }

    try {
      payload = jwt.verify(token, jwtSecret) as {
        userId?: string
        ver?: number
      }
    } catch {
      throw new HttpError(401, 'Invalid or expired token')
    }

    const user = payload.userId
      ? await prisma.user.findUnique({
          where: { id: payload.userId },
          select: { id: true, name: true, email: true, tokenVersion: true },
        })
      : null

    if (!user) {
      throw new HttpError(401, 'User no longer exists')
    }

    if (payload.ver !== user.tokenVersion) {
      throw new HttpError(401, 'Session expired, please log in again')
    }

    res.locals.user = { id: user.id, name: user.name, email: user.email }
    next()
  }
)
