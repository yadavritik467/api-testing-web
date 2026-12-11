import { PrismaClient } from '@prisma/client'
import logger from '../utils/logger.js'

export const prisma = new PrismaClient()

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export const dbConnection = async (retries = 10, baseDelayMs = 1000) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await prisma.$connect()
      logger.info('🚀 Database connected successfully')
      return
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      logger.error(
        `❌ DB connection failed (attempt ${attempt}/${retries}): ${message}`
      )

      if (attempt === retries) {
        throw error
      }

      const delay = Math.min(baseDelayMs * 2 ** (attempt - 1), 15_000)
      await sleep(delay)
    }
  }
}
