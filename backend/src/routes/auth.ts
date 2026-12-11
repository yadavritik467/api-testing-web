import bcrypt from 'bcryptjs'
import { Prisma } from '@prisma/client'
import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../db/db.js'
import { requireAuth, type AuthUser } from '../middleware/auth.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { HttpError } from '../utils/httpError.js'

const router = Router()
const jwtSecret = process.env.JWT_SECRET ?? 'dev_secret_change_me'

const signToken = (user: { id: string; email: string; tokenVersion: number }) =>
  jwt.sign(
    { userId: user.id, email: user.email, ver: user.tokenVersion },
    jwtSecret,
    { expiresIn: '1d' }
  )

const publicUser = (user: {
  id: string
  name: string
  email: string
  phone: string | null
}) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
})

router.post(
  '/srop-signup',
  asyncHandler(async (req, res) => {
    const { name, email, password, number } = req.body as {
      name?: string
      email?: string
      password?: string
      number?: string
    }

    if (!name || !email || !password) {
      throw new HttpError(400, 'Name, email and password are required')
    }

    if (await prisma.user.findUnique({ where: { email } })) {
      throw new HttpError(409, 'User already exists')
    }

    const user = await prisma.user
      .create({
        data: {
          name,
          email,
          phone: number ?? null,
          password: await bcrypt.hash(password, 10),
        },
      })
      .catch((error) => {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          throw new HttpError(409, 'User already exists')
        }
        throw error
      })

    return res
      .status(201)
      .json({ token: signToken(user), user: publicUser(user) })
  })
)

router.post(
  '/srop-login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body as {
      email?: string
      password?: string
    }

    if (!email || !password) {
      throw new HttpError(400, 'Email and password are required')
    }

    const user = await prisma.user.findUnique({ where: { email } })

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new HttpError(401, 'Invalid credentials')
    }

    return res.json({ token: signToken(user), user: publicUser(user) })
  })
)

router.post(
  '/logout',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const user = res.locals.user as AuthUser

    await prisma.user.update({
      where: { id: user.id },
      data: { tokenVersion: { increment: 1 } },
    })

    return res.json({ message: 'Logged out' })
  })
)

export default router
