import bcrypt from 'bcryptjs'
import { OrganizationRole, Prisma } from '@prisma/client'
import { Router } from 'express'
import { prisma } from '../db/db.js'
import { requireAuth, type AuthUser } from '../middleware/auth.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { HttpError } from '../utils/httpError.js'

const router = Router()
const DEFAULT_MEMBER_PASSWORD = 'Password@123'
router.use(requireAuth)

const findMember = (organizationId: string, userId: string) =>
  prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
  })

const requireMember = async (organizationId: string, userId: string) => {
  const member = await findMember(organizationId, userId)
  if (!member) {
    throw new HttpError(403, 'You are not a member of this organization')
  }
  return member
}

const requireAdmin = async (organizationId: string, userId: string) => {
  const member = await findMember(organizationId, userId)
  if (!member || member.role === OrganizationRole.MEMBER) {
    throw new HttpError(403, 'Only owners or admins can add members')
  }
  return member
}

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const user = res.locals.user as AuthUser
    const name = String(req.body?.name ?? '').trim()

    if (!name) {
      throw new HttpError(400, 'Organization name is required')
    }

    const organization = await prisma.organization.create({
      data: {
        name,
        ownerId: user.id,
        members: { create: { userId: user.id, role: OrganizationRole.OWNER } },
      },
    })

    return res
      .status(201)
      .json({ ...organization, role: OrganizationRole.OWNER })
  })
)

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const user = res.locals.user as AuthUser

    const rows = await prisma.organizationMember.findMany({
      where: { userId: user.id },
      include: { organization: true },
      orderBy: { createdAt: 'asc' },
    })

    return res.json(
      rows.map(({ organization, role }) => ({ ...organization, role }))
    )
  })
)

router.get(
  '/:organizationId',
  asyncHandler(async (req, res) => {
    const user = res.locals.user as AuthUser
    const organizationId = req.params.organizationId

    if (!organizationId) {
      throw new HttpError(400, 'Organization id is required')
    }

    const membership = await requireMember(organizationId, user.id)
    const organization = await prisma.organization.findUnique({
      where: { id: organizationId },
      include: { _count: { select: { members: true, collections: true } } },
    })

    if (!organization) {
      throw new HttpError(404, 'Organization not found')
    }

    const { _count, ...details } = organization

    return res.json({
      ...details,
      role: membership.role,
      memberCount: _count.members,
      collectionCount: _count.collections,
    })
  })
)

router.get(
  '/:organizationId/members',
  asyncHandler(async (req, res) => {
    const user = res.locals.user as AuthUser
    const organizationId = req.params.organizationId

    if (!organizationId) {
      throw new HttpError(400, 'Organization id is required')
    }

    await requireMember(organizationId, user.id)

    const members = await prisma.organizationMember.findMany({
      where: { organizationId },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'asc' },
    })

    return res.json(
      members.map(({ id, role, user: member }) => ({ id, role, user: member }))
    )
  })
)

router.post(
  '/:organizationId/members',
  asyncHandler(async (req, res) => {
    const user = res.locals.user as AuthUser
    const organizationId = req.params.organizationId
    const email = String(req.body?.email ?? '')
      .trim()
      .toLowerCase()
    const password =
      String(req.body?.password ?? '').trim() || DEFAULT_MEMBER_PASSWORD
    const role =
      req.body?.role === OrganizationRole.ADMIN
        ? OrganizationRole.ADMIN
        : OrganizationRole.MEMBER

    if (!organizationId || !email) {
      throw new HttpError(400, 'Organization id and email are required')
    }

    await requireAdmin(organizationId, user.id)

    let target = await prisma.user.findUnique({ where: { email } })
    let createdUser = false

    if (!target) {
      try {
        target = await prisma.user.create({
          data: {
            name: email.split('@')[0] ?? email,
            email,
            phone: null,
            password: await bcrypt.hash(password, 10),
          },
        })
        createdUser = true
      } catch (error) {
        if (
          !(error instanceof Prisma.PrismaClientKnownRequestError) ||
          error.code !== 'P2002'
        ) {
          throw error
        }
        target = await prisma.user.findUnique({ where: { email } })
      }
    }

    if (!target) {
      throw new HttpError(500, 'Could not resolve member account')
    }

    if (await findMember(organizationId, target.id)) {
      throw new HttpError(409, 'User is already a member')
    }

    const created = await prisma.organizationMember
      .create({
        data: { organizationId, userId: target.id, role },
        include: { user: { select: { id: true, name: true, email: true } } },
      })
      .catch((error) => {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          throw new HttpError(409, 'User is already a member')
        }
        throw error
      })

    return res.status(201).json({ ...created, createdUser })
  })
)

export default router
