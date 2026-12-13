import type { NextFunction, Request, Response } from 'express'
import { prisma } from '../db/db.js'
import { verify_token } from '../utils/security.js'
import { asyncHandler } from '../errors/asyncHandler.js'
import { HttpError } from '../errors/httpError.js'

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

    const payload = verify_token(token, next) as
      | { userId?: string; ver?: number }
      | undefined

    if (!payload) return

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

    const authenticatedUser = {
      id: user.id,
      _id: user.id,
      name: user.name,
      email: user.email,
    }

    ;(req as Request & { user?: typeof authenticatedUser }).user =
      authenticatedUser
    res.locals.user = authenticatedUser
    next()
  }
)
