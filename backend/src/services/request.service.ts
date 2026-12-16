import { HttpMethod, KeyValueScope, Prisma } from '@prisma/client'
import { prisma } from '../db/db.js'
import type { AuthUser } from '../middleware/auth.js'
import { asyncHandler } from '../errors/asyncHandler.js'
import { HttpError } from '../errors/httpError.js'
import {
  getAccessibleFolder,
  getAccessibleRequest,
  parseId,
} from '../utils/collectionAccess.js'
import { sendResponse } from '../utils/sendResponse.js'

const ITEM_SCOPES: Array<{ key: string; scope: KeyValueScope }> = [
  { key: 'headers', scope: KeyValueScope.HEADER },
  { key: 'params', scope: KeyValueScope.PARAM },
  { key: 'formData', scope: KeyValueScope.FORM_DATA },
]

const sanitizeItems = (
  value: unknown,
  requestId: number,
  scope: KeyValueScope
): Prisma.KeyValueCreateManyInput[] => {
  if (!Array.isArray(value)) return []

  return value
    .filter((item) => item && String(item.key ?? '').trim() !== '')
    .map((item) => ({
      requestId,
      scope,
      key: String(item.key).trim(),
      value: String(item.value ?? ''),
      enabled: Boolean(item.enabled),
      ...(scope === KeyValueScope.FORM_DATA
        ? { type: item.type === 'file' ? 'file' : 'text' }
        : {}),
    }))
}

const sanitizeAssertions = (value: unknown) => {
  if (!Array.isArray(value)) return []

  return value.slice(0, 50).map((item) => {
    const assertion = (item ?? {}) as Record<string, unknown>
    return {
      type: String(assertion.type ?? 'status'),
      path: String(assertion.path ?? ''),
      operator: String(assertion.operator ?? 'eq'),
      expected: assertion.expected ?? '',
    }
  })
}

const sanitizeExtractors = (value: unknown) => {
  if (!Array.isArray(value)) return []

  return value
    .slice(0, 50)
    .map((item) => {
      const extractor = (item ?? {}) as Record<string, unknown>
      return {
        name: String(extractor.name ?? '').trim(),
        path: String(extractor.path ?? '').trim(),
      }
    })
    .filter((extractor) => extractor.name && extractor.path)
}

const requestResponse = (request: {
  id: number
  name: string
  method: HttpMethod
  url: string
  body: string | null
  bodyMode: string
  assertions: Prisma.JsonValue | null
  extractors: Prisma.JsonValue | null
}) => ({
  reqId: request.id,
  reqName: request.name,
  method: request.method,
  url: request.url,
  body: request.body ?? '',
  bodyMode: request.bodyMode,
  assertions: request.assertions ?? [],
  extractors: request.extractors ?? [],
})

export const createRequestHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const folderId = parseId(req.body?.folderId, 'folder')

  await getAccessibleFolder(folderId, user.id)

  const name = String(req.body?.name ?? 'New Request').trim() || 'New Request'
  const request = await prisma.request.create({ data: { folderId, name } })

  return sendResponse(res, 'Request created', 201, {
    request: requestResponse(request),
  })
})

export const updateRequestHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const requestId = parseId(req.params.requestId, 'request')

  await getAccessibleRequest(requestId, user.id)

  const data: Prisma.RequestUpdateInput = {}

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

  if (typeof req.body?.body === 'string') {
    data.body = req.body.body
  }

  if (req.body?.bodyMode === 'raw' || req.body?.bodyMode === 'formData') {
    data.bodyMode = req.body.bodyMode
  }

  if (Array.isArray(req.body?.assertions)) {
    data.assertions = sanitizeAssertions(
      req.body.assertions
    ) as Prisma.InputJsonValue
  }

  if (Array.isArray(req.body?.extractors)) {
    data.extractors = sanitizeExtractors(
      req.body.extractors
    ) as Prisma.InputJsonValue
  }

  const itemUpdates = ITEM_SCOPES.map(({ key, scope }) => {
    const value = req.body?.[key]
    if (value === undefined) return null
    return {
      scope,
      items: sanitizeItems(value, requestId, scope),
    }
  }).filter(
    (
      update
    ): update is {
      scope: KeyValueScope
      items: Prisma.KeyValueCreateManyInput[]
    } => update !== null
  )

  if (!Object.keys(data).length && !itemUpdates.length) {
    throw new HttpError(400, 'No fields to update')
  }

  const request = await prisma.$transaction(async (tx) => {
    const updated = Object.keys(data).length
      ? await tx.request.update({ where: { id: requestId }, data })
      : await tx.request.findUniqueOrThrow({ where: { id: requestId } })

    for (const { scope, items } of itemUpdates) {
      await tx.keyValue.deleteMany({ where: { requestId, scope } })
      if (items.length) {
        await tx.keyValue.createMany({ data: items })
      }
    }

    return updated
  })

  return sendResponse(res, 'Request updated', 200, {
    request: requestResponse(request),
  })
})

export const deleteRequestHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const requestId = parseId(req.params.requestId, 'request')

  await getAccessibleRequest(requestId, user.id)
  await prisma.request.delete({ where: { id: requestId } })

  return sendResponse(res, 'Request deleted')
})
