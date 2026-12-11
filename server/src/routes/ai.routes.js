import { Router } from 'express';
import {
  classifyRequest,
  recommendServices,
  ragSearchServices,
} from '../controllers/ai.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validation.middleware.js';
import { aiAnalyzeSchema } from '../validators/request.validator.js';

const router = Router();

router.use(authenticate);
router.post('/classify', validateBody(aiAnalyzeSchema), classifyRequest);
router.post('/recommend', validateBody(aiAnalyzeSchema), recommendServices);
router.post('/search', validateBody(aiAnalyzeSchema), ragSearchServices);

export default router;
