import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import {
  createRequestHandler,
  deleteRequestHandler,
  updateRequestHandler,
} from '../services/request.service.js'

const router = Router()

router.use(requireAuth)
router.post('/', createRequestHandler)
router.patch('/:requestId', updateRequestHandler)
router.delete('/:requestId', deleteRequestHandler)

export default router
