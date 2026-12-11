import { KeyValueScope } from '@prisma/client'
import { Router } from 'express'
import { prisma } from '../db/db.js'
import logger from '../utils/logger.js'

const router = Router()

router.get('/', async (_req, res) => {
  try {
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

    const data = collections.map((collection) => ({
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

    res.json(data)
  } catch (error) {
    logger.error(
      `Failed to fetch collections: ${error instanceof Error ? error.message : error}`
    )
    res.status(500).json({ message: 'Failed to fetch collections' })
  }
})

export default router
