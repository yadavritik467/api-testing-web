import { KeyValueScope } from '@prisma/client'
import { prisma } from '../db/db.js'
import type { AuthUser } from '../middleware/auth.js'
import { asyncHandler } from '../errors/asyncHandler.js'
import {
  getAccessibleCollection,
  parseId,
} from '../utils/collectionAccess.js'
import { HttpError } from '../errors/httpError.js'
import { sendResponse } from '../utils/sendResponse.js'

const ensureOrganizationMember = async (
  organizationId: string,
  userId: string
) => {
  const membership = await prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
  })

  if (!membership) {
    throw new HttpError(403, 'You are not a member of this organization')
  }
}

export const getCollectionsHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const organizationId =
    typeof req.query.organizationId === 'string' && req.query.organizationId
      ? req.query.organizationId
      : null

  if (organizationId) {
    await ensureOrganizationMember(organizationId, user.id)
  }

  const collectionsData = await prisma.collection.findMany({
    where: organizationId
      ? { organizationId }
      : { userId: user.id, organizationId: null },
    orderBy: { id: 'asc' },
    include: {
      folders: {
        orderBy: { id: 'asc' },
        include: {
          requests: {
            orderBy: { id: 'asc' },
            include: { items: { orderBy: { id: 'asc' } } },
          },
        },
      },
    },
  })

  const collections = collectionsData.map((collection) => ({
    id: collection.id,
    isCollectionOpen: collection.isOpen,
    isEditing: false,
    collectionName: collection.name,
    organizationId: collection.organizationId,
    hasFolder: collection.folders.map((folder) => ({
      folderId: folder.id,
      folderName: folder.name,
      isFolderOpen: folder.isOpen,
      isEditing: false,
      hasRequests: folder.requests.map((request) => ({
        reqId: request.id,
        isEditing: false,
        reqName: request.name,
        method: request.method,
        url: request.url,
        body: request.body ?? '',
        bodyMode: request.bodyMode,
        assertions: request.assertions ?? [],
        extractors: request.extractors ?? [],
        headers: request.items
          .filter((item) => item.scope === KeyValueScope.HEADER)
          .map(({ key, value, enabled }) => ({ key, value, enabled })),
        params: request.items
          .filter((item) => item.scope === KeyValueScope.PARAM)
          .map(({ key, value, enabled }) => ({ key, value, enabled })),
        formData: request.items
          .filter((item) => item.scope === KeyValueScope.FORM_DATA)
          .map(({ key, value, enabled, type }) => ({
            key,
            value,
            enabled,
            type,
          })),
      })),
    })),
  }))

  return sendResponse(res, 'Collections fetched', 200, { collections })
})

export const createCollectionHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const organizationId = req.body?.organizationId
    ? String(req.body.organizationId)
    : null
  const name =
    String(req.body?.name ?? 'New Collection').trim() || 'New Collection'

  if (organizationId) {
    await ensureOrganizationMember(organizationId, user.id)
  }

  const collection = await prisma.collection.create({
    data: {
      name,
      userId: user.id,
      organizationId,
      folders: {
        create: {
          name: 'New Folder',
          requests: { create: { name: 'New Request' } },
        },
      },
    },
    include: { folders: { include: { requests: true } } },
  })

  const folder = collection.folders[0]
  const request = folder?.requests[0]

  return sendResponse(res, 'Collection created', 201, {
    collection: {
      id: collection.id,
      collectionName: collection.name,
      organizationId: collection.organizationId,
      folderId: folder?.id,
      reqId: request?.id,
    },
  })
})

export const renameCollectionHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const collectionId = parseId(req.params.collectionId, 'collection')
  const name = String(req.body?.name ?? '').trim()

  await getAccessibleCollection(collectionId, user.id)

  if (!name) {
    throw new HttpError(400, 'Collection name is required')
  }

  const collection = await prisma.collection.update({
    where: { id: collectionId },
    data: { name },
  })

  return sendResponse(res, 'Collection renamed', 200, {
    collection: { id: collection.id, collectionName: collection.name },
  })
})

export const deleteCollectionHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const collectionId = parseId(req.params.collectionId, 'collection')

  await getAccessibleCollection(collectionId, user.id)
  await prisma.collection.delete({ where: { id: collectionId } })

  return sendResponse(res, 'Collection deleted')
})
