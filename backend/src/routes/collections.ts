import { KeyValueScope } from '@prisma/client'
import { Router } from 'express'
import { prisma } from '../db/db.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const collections = await prisma.collection.findMany({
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

    return res.json(
      collections.map((collection) => ({
        id: collection.id,
        isCollectionOpen: collection.isOpen,
        isEditing: false,
        collectionName: collection.name,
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
    )
  })
)

export default router
