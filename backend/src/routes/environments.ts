import { Router } from 'express'
import { prisma } from '../db/db.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const environments = await prisma.environment.findMany({
      orderBy: { id: 'asc' },
    })

    return res.json(
      environments.map(({ key, value, enabled }) => ({ key, value, enabled }))
    )
  })
)

export default router
