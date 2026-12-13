import { HttpMethod } from '@prisma/client'
import { prisma } from '../db/db.js'
import type { AuthUser } from '../middleware/auth.js'
import { asyncHandler } from '../errors/asyncHandler.js'
import {
  getAccessibleFolder,
  getAccessibleRequest,
  parseId,
} from '../utils/collectionAccess.js'
import { HttpError } from '../errors/httpError.js'
import { sendResponse } from '../utils/sendResponse.js'

export const createRequestHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const folderId = parseId(req.body?.folderId, 'folder')

  await getAccessibleFolder(folderId, user.id)

  const name = String(req.body?.name ?? 'New Request').trim() || 'New Request'
  const request = await prisma.request.create({ data: { folderId, name } })

  return sendResponse(res, 'Request created', 201, {
    request: {
      reqId: request.id,
      reqName: request.name,
      method: request.method,
      url: request.url,
    },
  })
})

export const updateRequestHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const requestId = parseId(req.params.requestId, 'request')

  await getAccessibleRequest(requestId, user.id)

  const data: { name?: string; method?: HttpMethod; url?: string } = {}

  if (typeof req.body?.name === 'string' && req.body.name.trim()) {
    data.name = req.body.name.trim()
  }

  if (typeof req.body?.method === 'string') {
    const method = req.body.method as HttpMethod
    if (Object.values(HttpMethod).includes(method)) {
      data.method = method
    }
  }

  if (typeof req.body?.url === 'string') {
    data.url = req.body.url
  }

  if (!Object.keys(data).length) {
    throw new HttpError(400, 'No fields to update')
  }

  const request = await prisma.request.update({
    where: { id: requestId },
    data,
  })

  return sendResponse(res, 'Request updated', 200, {
    request: {
      reqId: request.id,
      reqName: request.name,
      method: request.method,
      url: request.url,
    },
  })
})

export const deleteRequestHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const requestId = parseId(req.params.requestId, 'request')

  await getAccessibleRequest(requestId, user.id)
  await prisma.request.delete({ where: { id: requestId } })

  return sendResponse(res, 'Request deleted')
})
