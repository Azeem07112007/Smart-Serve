import { Router } from 'express';
import {
  getDashboard,
  getAdminBookings,
  getAdminCustomers,
  getAdminRequests,
} from '../controllers/admin.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';

const router = Router();

router.use(authenticate, authorize('admin'));
router.get('/dashboard', getDashboard);
router.get('/bookings', getAdminBookings);
router.get('/customers', getAdminCustomers);
router.get('/requests', getAdminRequests);

export default router;
