import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { getCollectionsHandler } from '../services/collection.service.js'

const router = Router()

router.use(requireAuth)
router.get('/', getCollectionsHandler)

export default router
