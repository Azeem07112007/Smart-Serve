import { Router } from 'express';
import {
  createRequest,
  getMyRequests,
  getRequestById,
  getAllRequests,
} from '../controllers/request.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateBody } from '../middleware/validation.middleware.js';
import { createRequestSchema } from '../validators/request.validator.js';

const router = Router();

router.use(authenticate);
router.post('/', validateBody(createRequestSchema), createRequest);
router.get('/my', getMyRequests);
router.get('/', authorize('admin'), getAllRequests);
router.get('/:id', getRequestById);

export default router;
