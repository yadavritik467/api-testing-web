import { Router } from 'express'
import { getEnvironmentsHandler } from '../services/environment.service.js'

const router = Router()

router.get('/', getEnvironmentsHandler)

export default router
