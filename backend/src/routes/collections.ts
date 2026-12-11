import { Router } from 'express'
import { getCollectionsHandler } from '../services/collection.service.js'

const router = Router()

router.get('/', getCollectionsHandler)

export default router
