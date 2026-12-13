import { prisma } from '../db/db.js'
import type { AuthUser } from '../middleware/auth.js'
import { asyncHandler } from '../errors/asyncHandler.js'
import {
  getAccessibleCollection,
  getAccessibleFolder,
  parseId,
} from '../utils/collectionAccess.js'
import { HttpError } from '../errors/httpError.js'
import { sendResponse } from '../utils/sendResponse.js'

export const createFolderHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const collectionId = parseId(req.body?.collectionId, 'collection')

  await getAccessibleCollection(collectionId, user.id)

  const name = String(req.body?.name ?? 'New Folder').trim() || 'New Folder'
  const folder = await prisma.folder.create({
    data: {
      collectionId,
      name,
      requests: { create: { name: 'New Request' } },
    },
    include: { requests: true },
  })

  const request = folder.requests[0]

  return sendResponse(res, 'Folder created', 201, {
    folder: {
      folderId: folder.id,
      folderName: folder.name,
      isFolderOpen: folder.isOpen,
      reqId: request?.id,
    },
  })
})

export const renameFolderHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const folderId = parseId(req.params.folderId, 'folder')
  const name = String(req.body?.name ?? '').trim()

  await getAccessibleFolder(folderId, user.id)

  if (!name) {
    throw new HttpError(400, 'Folder name is required')
  }

  const folder = await prisma.folder.update({
    where: { id: folderId },
    data: { name },
  })

  return sendResponse(res, 'Folder renamed', 200, {
    folder: { folderId: folder.id, folderName: folder.name },
  })
})

export const deleteFolderHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const folderId = parseId(req.params.folderId, 'folder')

  await getAccessibleFolder(folderId, user.id)
  await prisma.folder.delete({ where: { id: folderId } })

  return sendResponse(res, 'Folder deleted')
})
