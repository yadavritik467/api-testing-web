import { prisma } from '../db/db.js'
import { asyncHandler } from '../errors/asyncHandler.js'
import { sendResponse } from '../utils/sendResponse.js'

export const getEnvironments = async () => {
  const environments = await prisma.environment.findMany({
    orderBy: { id: 'asc' },
  })

  return environments.map(({ key, value, enabled }) => ({
    key,
    value,
    enabled,
  }))
}

export const getEnvironmentsHandler = asyncHandler(async (_req, res) => {
  const environments = await getEnvironments()
  return sendResponse(res, 'Environments fetched', 200, { environments })
})
