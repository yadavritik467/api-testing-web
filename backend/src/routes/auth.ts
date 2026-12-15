import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import {
  loginHandler,
  logoutHandler,
  refreshTokenHandler,
  signupHandler,
} from '../services/auth.service.js'

const router = Router()

router.post('/srop-signup', signupHandler)
router.post('/srop-login', loginHandler)
router.post('/refresh-token', requireAuth, refreshTokenHandler)
router.post('/logout', requireAuth, logoutHandler)

export default router
