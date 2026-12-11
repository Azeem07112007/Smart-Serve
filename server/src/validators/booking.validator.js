import { z } from 'zod';
import { BOOKING_STATUSES } from '../models/Booking.js';

export const createBookingSchema = z.object({
  serviceId: z.string().trim().min(1, 'Service ID is required'),
  requestId: z.string().trim().optional().nullable(),
  appointmentDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Appointment date must be in YYYY-MM-DD format'),
  timeSlot: z.string().trim().min(1, 'Time slot is required'),
  notes: z.string().trim().max(1000).optional().default(''),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
  note: z.string().trim().max(500).optional().default(''),
});

export const cancelBookingSchema = z.object({
  note: z.string().trim().max(500).optional().default('Cancelled by customer'),
});
