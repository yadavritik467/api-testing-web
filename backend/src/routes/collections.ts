import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import {
  createCollectionHandler,
  deleteCollectionHandler,
  getCollectionsHandler,
  renameCollectionHandler,
} from '../services/collection.service.js'
import {
  getCollectionVariablesHandler,
  updateCollectionVariablesHandler,
} from '../services/collectionVariable.service.js'

const router = Router()

router.use(requireAuth)
router.get('/', getCollectionsHandler)
router.post('/', createCollectionHandler)
router.get('/:collectionId/variables', getCollectionVariablesHandler)
router.put('/:collectionId/variables', updateCollectionVariablesHandler)
router.patch('/:collectionId', renameCollectionHandler)
router.delete('/:collectionId', deleteCollectionHandler)

export default router
