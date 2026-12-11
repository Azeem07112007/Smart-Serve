import { z } from 'zod';

const VALID_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIME_SLOT_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const createServiceSchema = z.object({
  name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(120),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1500),
  category: z.string().trim().min(2, 'Category is required').max(80),
  price: z.coerce.number().min(0, 'Price cannot be negative'),
  durationMinutes: z.coerce.number().int().min(15, 'Duration must be at least 15 minutes').default(60),
  isAvailable: z.boolean().optional().default(true),
  availableDays: z
    .array(z.enum(VALID_DAYS))
    .min(1, 'Select at least one available day')
    .optional(),
  timeSlots: z
    .array(z.string().regex(TIME_SLOT_REGEX, 'Time slots must be in HH:MM format'))
    .min(1, 'Provide at least one time slot')
    .optional(),
});

export const updateServiceSchema = createServiceSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided to update' }
);
