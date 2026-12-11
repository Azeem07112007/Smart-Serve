import { z } from 'zod';

export const createRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, 'Please describe your issue in at least 10 characters')
    .max(2000, 'Description cannot exceed 2000 characters'),
  autoClassify: z.boolean().optional().default(true),
});

export const aiAnalyzeSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, 'Please provide at least 10 characters for AI analysis')
    .max(2000),
  requestId: z.string().trim().optional(),
});
