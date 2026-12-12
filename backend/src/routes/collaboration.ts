import express from 'express'
import {
  add_collaborator_api,
  get_all_collaborator_api,
} from '../controller/collaboration.controller.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()

router.post('/add-collaboration', requireAuth, add_collaborator_api)
router.get('/all-collaborators', requireAuth, get_all_collaborator_api)

export default router
