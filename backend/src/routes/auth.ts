import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import {
  loginHandler,
  logoutHandler,
  signupHandler,
} from '../services/auth.service.js'

const router = Router()

router.post('/srop-signup', signupHandler)
router.post('/srop-login', loginHandler)
router.post('/logout', requireAuth, logoutHandler)

export default router
