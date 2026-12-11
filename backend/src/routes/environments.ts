import { Router } from 'express'
import { prisma } from '../db/db.js'
import logger from '../utils/logger.js'

const router = Router()

router.get('/', async (_req, res) => {
  try {
    const environments = await prisma.environment.findMany({
      orderBy: { id: 'asc' },
    })

    res.json(
      environments.map(({ key, value, enabled }) => ({ key, value, enabled }))
    )
  } catch (error) {
    logger.error(
      `Failed to fetch environments: ${error instanceof Error ? error.message : error}`
    )
    res.status(500).json({ message: 'Failed to fetch environments' })
  }
})

export default router
