import { CollectionVariableScope } from '@prisma/client'
import { prisma } from '../db/db.js'
import type { AuthUser } from '../middleware/auth.js'
import { asyncHandler } from '../errors/asyncHandler.js'
import { getAccessibleCollection, parseId } from '../utils/collectionAccess.js'
import { sendResponse } from '../utils/sendResponse.js'

type VariableRow = { key?: unknown; value?: unknown; enabled?: unknown }

const toRows = (items: unknown, scope: CollectionVariableScope) => {
  const rows = Array.isArray(items) ? (items as VariableRow[]) : []

  return rows.map((item) => ({
    key: String(item?.key ?? ''),
    value: String(item?.value ?? ''),
    enabled: Boolean(item?.enabled),
    scope,
  }))
}


const toPayload = (rows: ReturnType<typeof toRows>) =>
  rows.map(({ key, value, enabled }) => ({ key, value, enabled }))

export const getCollectionVariablesHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const collectionId = parseId(req.params.collectionId, 'collection')

  await getAccessibleCollection(collectionId, user.id)

  const variables = await prisma.collectionVariable.findMany({
    where: { collectionId },
    orderBy: { id: 'asc' },
  })

  const headers = variables
    .filter((variable) => variable.scope === CollectionVariableScope.HEADER)
    .map(({ key, value, enabled }) => ({ key, value, enabled }))
  const environments = variables
    .filter(
      (variable) => variable.scope === CollectionVariableScope.ENVIRONMENT
    )
    .map(({ key, value, enabled }) => ({ key, value, enabled }))

  return sendResponse(res, 'Collection variables fetched', 200, {
    headers,
    environments,
  })
})

export const updateCollectionVariablesHandler = asyncHandler(
  async (req, res) => {
    const user = res.locals.user as AuthUser
    const collectionId = parseId(req.params.collectionId, 'collection')

    await getAccessibleCollection(collectionId, user.id)

    const headers = toRows(
      req.body?.headers,
      CollectionVariableScope.HEADER
    )
    const environments = toRows(
      req.body?.environments,
      CollectionVariableScope.ENVIRONMENT
    )

    await prisma.$transaction(async (tx) => {
      await tx.collectionVariable.deleteMany({ where: { collectionId } })

      const data = [
        ...headers.map((row) => ({ ...row, collectionId })),
        ...environments.map((row) => ({ ...row, collectionId })),
      ]

      if (data.length) {
        await tx.collectionVariable.createMany({ data })
      }
    })

    return sendResponse(res, 'Collection variables updated', 200, {
      headers: toPayload(headers),
      environments: toPayload(environments),
    })
  }
)
