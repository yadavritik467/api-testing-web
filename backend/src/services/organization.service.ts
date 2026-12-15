import { OrganizationRole, Prisma } from '@prisma/client'
import { prisma } from '../db/db.js'
import type { AuthUser } from '../middleware/auth.js'
import { asyncHandler } from '../errors/asyncHandler.js'
import { HttpError } from '../errors/httpError.js'
import { hashed_password } from '../utils/security.js'
import { sendResponse } from '../utils/sendResponse.js'

const DEFAULT_MEMBER_PASSWORD = 'Password@123'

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

export const createOrganization = async (ownerId: string, rawName: unknown) => {
  const name = String(rawName ?? '').trim()

  if (!name) {
    throw new HttpError(400, 'Organization name is required')
  }

  const organization = await prisma.organization.create({
    data: {
      name,
      ownerId,
      members: { create: { userId: ownerId, role: OrganizationRole.OWNER } },
    },
  })

  return { ...organization, role: OrganizationRole.OWNER }
}

export const getOrganizations = async (userId: string) => {
  const rows = await prisma.organizationMember.findMany({
    where: { userId },
    include: { organization: true },
    orderBy: { createdAt: 'asc' },
  })

  return rows.map(({ organization, role }) => ({ ...organization, role }))
}

export const getOrganization = async (
  organizationId: string,
  userId: string
) => {
  const membership = await requireMember(organizationId, userId)
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: { _count: { select: { members: true, collections: true } } },
  })

  if (!organization) {
    throw new HttpError(404, 'Organization not found')
  }

  const { _count, ...details } = organization

  return {
    ...details,
    role: membership.role,
    memberCount: _count.members,
    collectionCount: _count.collections,
  }
}

export const getMembers = async (organizationId: string, userId: string) => {
  await requireMember(organizationId, userId)

  const members = await prisma.organizationMember.findMany({
    where: { organizationId },
    include: { user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'asc' },
  })

  return members.map(({ id, role, user }) => ({ id, role, user }))
}

export const addMember = async (
  organizationId: string,
  requesterId: string,
  input: { email?: unknown; password?: unknown; role?: unknown }
) => {
  const email = String(input.email ?? '')
    .trim()
    .toLowerCase()
  const password =
    String(input.password ?? '').trim() || DEFAULT_MEMBER_PASSWORD
  const role =
    input.role === OrganizationRole.ADMIN
      ? OrganizationRole.ADMIN
      : OrganizationRole.MEMBER

  if (!email) {
    throw new HttpError(400, 'Member email is required')
  }

  await requireAdmin(organizationId, requesterId)

  let target = await prisma.user.findUnique({ where: { email } })
  let createdUser = false

  if (!target) {
    try {
      target = await prisma.user.create({
        data: {
          name: email.split('@')[0] ?? email,
          email,
          phone: null,
          password: await hashed_password(password),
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

  return { ...created, createdUser }
}

export const createOrganizationHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const organization = await createOrganization(user.id, req.body?.name)
  return sendResponse(res, 'Organization created', 201, organization)
})

export const getOrganizationsHandler = asyncHandler(async (_req, res) => {
  const user = res.locals.user as AuthUser
  const organizations = await getOrganizations(user.id)
  return sendResponse(res, 'Organizations fetched', 200, { organizations })
})

export const getOrganizationHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const organizationId = req.params.organizationId

  if (!organizationId) {
    throw new HttpError(400, 'Organization id is required')
  }

  const organization = await getOrganization(organizationId, user.id)
  return sendResponse(res, 'Organization fetched', 200, organization)
})

export const getMembersHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const organizationId = req.params.organizationId

  if (!organizationId) {
    throw new HttpError(400, 'Organization id is required')
  }

  const members = await getMembers(organizationId, user.id)
  return sendResponse(res, 'Members fetched', 200, { members })
})

export const addMemberHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const organizationId = req.params.organizationId

  if (!organizationId) {
    throw new HttpError(400, 'Organization id is required')
  }

  const member = await addMember(organizationId, user.id, req.body)
  return sendResponse(res, 'Member added', 201, member)
})
