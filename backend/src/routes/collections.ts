import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import {
  createCollectionHandler,
  deleteCollectionHandler,
  getCollectionsHandler,
  renameCollectionHandler,
} from '../services/collection.service.js'

const router = Router()

router.use(requireAuth)
router.get('/', getCollectionsHandler)
router.post('/', createCollectionHandler)
router.patch('/:collectionId', renameCollectionHandler)
router.delete('/:collectionId', deleteCollectionHandler)

export default router
