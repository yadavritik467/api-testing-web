import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'
import {
  addMemberHandler,
  createOrganizationHandler,
  getMembersHandler,
  getOrganizationHandler,
  getOrganizationsHandler,
} from '../services/organization.service.js'

const router = Router()

router.use(requireAuth)

router.post('/', createOrganizationHandler)
router.get('/', getOrganizationsHandler)
router.get('/:organizationId', getOrganizationHandler)
router.get('/:organizationId/members', getMembersHandler)
router.post('/:organizationId/members', addMemberHandler)

export default router
