import cors from 'cors'
import express from 'express'
import { dbConnection, prisma } from './db/db.js'
import { errorHandler } from './middleware/error.js'
import { apiRateLimit, authRateLimit } from './middleware/rateLimit.js'
import authRoutes from './routes/auth.js'
import collectionRoutes from './routes/collections.js'
import environmentRoutes from './routes/environments.js'
import folderRoutes from './routes/folders.js'
import organizationRoutes from './routes/organizations.js'
import requestRoutes from './routes/requests.js'
import logger from './utils/logger.js'
import { sendResponse } from './utils/sendResponse.js'

const app = express()

const port = 4500
app.use(
  cors({
    origin: [
      'http://localhost:5174',
      'http://127.0.0.1:5174',
      'https://yadavritik467.github.io',
    ],
    credentials: true,
  })
)

app.use(express.json({ limit: '50mb' }))
app.use(express.urlencoded({ extended: true, limit: '50mb' }))

app.use('/api', apiRateLimit)
app.use(['/api/v1/srop-login', '/api/v1/srop-signup'], authRateLimit)

app.get('/', (_req, res) => {
  return sendResponse(res, 'API is running', 200, {
    service: 'api-testing-web',
  })
})

app.use('/api/v1', authRoutes)
app.use('/api/v1/collections', collectionRoutes)
app.use('/api/v1/environments', environmentRoutes)
app.use('/api/v1/folders', folderRoutes)
app.use('/api/v1/requests', requestRoutes)
app.use('/api/v1/organizations', organizationRoutes)
app.use(errorHandler)

const start = async () => {
  try {
    await dbConnection()
  } catch {
    logger.error('Database unavailable after retries, exiting')
    process.exit(1)
  }

  const server = app.listen(port, () => {
    logger.info(`server is running on  ${port}`)
  })

  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down`)

    server.close(async (error) => {
      if (error) {
        logger.error(`HTTP server close failed: ${error.message}`)
        process.exit(1)
      }

      try {
        await prisma.$disconnect()
        logger.info('Database disconnected')
        process.exit(0)
      } catch (disconnectError) {
        logger.error(
          `Database disconnect failed: ${
            disconnectError instanceof Error
              ? disconnectError.message
              : disconnectError
          }`
        )
        process.exit(1)
      }
    })

    setTimeout(() => {
      logger.error('Forced shutdown after timeout')
      process.exit(1)
    }, 10_000).unref()
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}

start()
