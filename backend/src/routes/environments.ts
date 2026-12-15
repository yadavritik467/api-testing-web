import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import { getEnvironmentsHandler } from '../services/environment.service.js'

const router = Router()

router.use(requireAuth)
router.get('/', getEnvironmentsHandler)

export default router
