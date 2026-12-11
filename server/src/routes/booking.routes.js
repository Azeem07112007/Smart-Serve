import { Router } from 'express';
import {
  getBookingSlots,
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  updateBookingStatus,
} from '../controllers/booking.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validateBody } from '../middleware/validation.middleware.js';
import {
  createBookingSchema,
  updateBookingStatusSchema,
  cancelBookingSchema,
} from '../validators/booking.validator.js';

const router = Router();

router.use(authenticate);
router.get('/slots', getBookingSlots);
router.post('/', validateBody(createBookingSchema), createBooking);
router.get('/my', getMyBookings);
router.get('/:id', getBookingById);
router.patch('/:id/cancel', validateBody(cancelBookingSchema), cancelBooking);
router.patch(
  '/:id/status',
  authorize('admin'),
  validateBody(updateBookingStatusSchema),
  updateBookingStatus
);

export default router;
