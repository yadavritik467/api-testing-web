import { prisma } from '../db/db.js'
import { HttpError } from '../errors/httpError.js'

const memberSelect = (userId: string) => ({
  organization: {
    select: { members: { where: { userId }, select: { id: true } } },
  },
})

const assertOwnerOrMember = (
  collection: { userId: string | null },
  organization: { members: { id: string }[] } | null,
  userId: string
) => {
  if (collection.userId !== userId && !organization?.members.length) {
    throw new HttpError(403, 'You do not have access to this collection')
  }
}

export const getAccessibleCollection = async (
  collectionId: number,
  userId: string
) => {
  const collection = await prisma.collection.findUnique({
    where: { id: collectionId },
    include: memberSelect(userId),
  })

  if (!collection) {
    throw new HttpError(404, 'Collection not found')
  }

  assertOwnerOrMember(collection, collection.organization, userId)
  return collection
}

export const getAccessibleFolder = async (folderId: number, userId: string) => {
  const folder = await prisma.folder.findUnique({
    where: { id: folderId },
    include: { collection: { include: memberSelect(userId) } },
  })

  if (!folder) {
    throw new HttpError(404, 'Folder not found')
  }

  assertOwnerOrMember(folder.collection, folder.collection.organization, userId)
  return folder
}

export const getAccessibleRequest = async (
  requestId: number,
  userId: string
) => {
  const request = await prisma.request.findUnique({
    where: { id: requestId },
    include: {
      folder: { include: { collection: { include: memberSelect(userId) } } },
    },
  })

  if (!request) {
    throw new HttpError(404, 'Request not found')
  }

  assertOwnerOrMember(
    request.folder.collection,
    request.folder.collection.organization,
    userId
  )
  return request
}

export const parseId = (value: unknown, label: string) => {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, `Invalid ${label} id`)
  }
  return id
}
