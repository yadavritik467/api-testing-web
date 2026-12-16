import { Prisma } from '@prisma/client'
import { prisma } from '../db/db.js'
import type { AuthUser } from '../middleware/auth.js'
import { asyncHandler } from '../errors/asyncHandler.js'
import { HttpError } from '../errors/httpError.js'
import { getAccessibleCollection, parseId } from '../utils/collectionAccess.js'
import { sendResponse } from '../utils/sendResponse.js'

const toNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.round(parsed) : fallback
}

const toJson = (value: unknown): Prisma.InputJsonValue | undefined => {
  if (value === undefined) return undefined
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue
}

const toResultRow = (
  input: Record<string, unknown>
): Prisma.CollectionRunResultCreateWithoutRunInput => {
  const requestId = toNumber(input.requestId, 0)
  const row: Prisma.CollectionRunResultCreateWithoutRunInput = {
    ...(requestId > 0 ? { request: { connect: { id: requestId } } } : {}),
    requestName: String(input.requestName ?? 'Request'),
    method: String(input.method ?? 'GET'),
    url: String(input.url ?? ''),
    statusCode: input.statusCode == null ? null : toNumber(input.statusCode),
    durationMs: toNumber(input.durationMs),
    passed: Boolean(input.passed),
    error: input.error == null ? null : String(input.error),
  }

  const assertionResults = toJson(input.assertionResults)
  const extracted = toJson(input.extracted)

  if (assertionResults !== undefined) row.assertionResults = assertionResults
  if (extracted !== undefined) row.extracted = extracted

  return row
}

export const createRunHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const collectionId = parseId(req.params.collectionId, 'collection')

  await getAccessibleCollection(collectionId, user.id)

  const rawResults: unknown[] = Array.isArray(req.body?.results)
    ? req.body.results
    : []

  if (!rawResults.length) {
    throw new HttpError(400, 'Run must contain at least one result')
  }

  const results = rawResults
    .slice(0, 500)
    .map((result) =>
      toResultRow((result ?? {}) as Record<string, unknown>)
    )
  const total = results.length
  const passed = results.filter((result) => result.passed).length
  const failed = total - passed
  const durationMs =
    toNumber(req.body?.durationMs) ||
    results.reduce((sum, result) => sum + result.durationMs, 0)

  const run = await prisma.collectionRun.create({
    data: {
      collectionId,
      userId: user.id,
      total,
      passed,
      failed,
      durationMs,
      results: { create: results },
    },
    include: { results: { orderBy: { id: 'asc' } } },
  })

  return sendResponse(res, 'Run saved', 201, { run })
})

export const getRunsHandler = asyncHandler(async (req, res) => {
  const user = res.locals.user as AuthUser
  const collectionId = parseId(req.params.collectionId, 'collection')

  await getAccessibleCollection(collectionId, user.id)

  const runs = await prisma.collectionRun.findMany({
    where: { collectionId },
    orderBy: { createdAt: 'desc' },
    take: 20,
    include: { results: { orderBy: { id: 'asc' } } },
  })

  return sendResponse(res, 'Runs fetched', 200, { runs })
})
