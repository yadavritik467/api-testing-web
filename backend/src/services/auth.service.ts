import { Prisma } from '@prisma/client'
import { prisma } from '../db/db.js'
import type { AuthUser } from '../middleware/auth.js'
import { asyncHandler } from '../errors/asyncHandler.js'
import { HttpError } from '../errors/httpError.js'
import {
  compare_password,
  generate_token,
  hashed_password,
} from '../utils/security.js'
import { sendResponse } from '../utils/sendResponse.js'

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

export const signup = async (input: {
  name?: string
  email?: string
  password?: string
  number?: string
}) => {
  const { name, email, password, number } = input

  if (!name || !email || !password) {
    throw new HttpError(400, 'Name, email and password are required')
  }

  if (await prisma.user.findUnique({ where: { email } })) {
    throw new HttpError(409, 'User already exists')
  }
  const hash_pass = await hashed_password(password)
  const user = await prisma.user
    .create({
      data: {
        name,
        email,
        phone: number ?? null,
        password: hash_pass,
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

  return { token: generate_token(user.id, user.tokenVersion), user: publicUser(user) }
}

export const login = async (input: { email?: string; password?: string }) => {
  const { email, password } = input

  if (!email || !password) {
    throw new HttpError(400, 'Email and password are required')
  }

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    throw new HttpError(401, 'Invalid credentials')
  }
  const is_match = await compare_password(password, user.password)

  if (!is_match) {
    throw new HttpError(401, 'Invalid credentials')
  }

  return { token: generate_token(user.id, user.tokenVersion), user: publicUser(user) }
}

export const logout = async (userId: string) => {
  await prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
  })
}

export const signupHandler = asyncHandler(async (req, res) => {
  const data = await signup(req.body)
  return sendResponse(res, 'Account created', 201, data)
})

export const loginHandler = asyncHandler(async (req, res) => {
  const data = await login(req.body)
  return sendResponse(res, 'Logged in', 200, data)
})

export const logoutHandler = asyncHandler(async (_req, res) => {
  const user = res.locals.user as AuthUser
  await logout(user.id)
  return sendResponse(res, 'Logged out')
})

export const refreshToken = async (userId: string) => {
  const user = await prisma.user.findUnique({ where: { id: userId } })

  if (!user) {
    throw new HttpError(401, 'User no longer exists')
  }

  return { token: generate_token(user.id, user.tokenVersion), user: publicUser(user) }
}

export const refreshTokenHandler = asyncHandler(async (_req, res) => {
  const user = res.locals.user as AuthUser
  const data = await refreshToken(user.id)
  return sendResponse(res, 'Token refreshed', 200, data)
})
