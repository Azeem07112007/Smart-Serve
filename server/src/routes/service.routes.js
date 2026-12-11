import { Router } from 'express';
import {
  getServices,
  getService,
  createService,
  updateService,
  deleteService,
  reindexServices,
} from '../controllers/service.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateBody } from '../middleware/validation.middleware.js';
import { createServiceSchema, updateServiceSchema } from '../validators/service.validator.js';

const router = Router();

// Optional auth on GET /services so admins can pass ?includeUnavailable=true if authenticated
function optionalAuthenticate(req, res, next) {
  if (!req.headers.authorization) return next();
  return authenticate(req, res, next);
}

router.get('/', optionalAuthenticate, getServices);
router.post('/reindex', authenticate, authorize('admin'), reindexServices);
router.get('/:id', getService);
router.post('/', authenticate, authorize('admin'), validateBody(createServiceSchema), createService);
router.patch('/:id', authenticate, authorize('admin'), validateBody(updateServiceSchema), updateService);
router.delete('/:id', authenticate, authorize('admin'), deleteService);

export default router;
