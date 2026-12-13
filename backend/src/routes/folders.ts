import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import {
  createFolderHandler,
  deleteFolderHandler,
  renameFolderHandler,
} from '../services/folder.service.js'

const router = Router()

router.use(requireAuth)
router.post('/', createFolderHandler)
router.patch('/:folderId', renameFolderHandler)
router.delete('/:folderId', deleteFolderHandler)

export default router
