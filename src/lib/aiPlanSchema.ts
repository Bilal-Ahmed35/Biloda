import { z } from 'zod';
import { AppError } from '@/lib/errors';

export const aiPlanRequestSchema = z.object({
  pinIds: z
    .array(z.string().uuid('Each selected Pin must have a valid ID.'))
    .min(1, 'Select at least 1 Pin to generate a plan.')
    .max(12, 'Select up to 12 Pins per plan.'),
  boardId: z.string().uuid().optional().nullable(),
  currency: z.enum(['PKR', 'USD', 'EUR', 'GBP', 'CAD', 'AUD']).default('PKR'),
  instructions: z.string().trim().max(600, 'Instructions must be 600 characters or less.').optional(),
});

export const aiMaterialSchema = z.object({
  name: z.string().min(1),
  quantity: z.string().min(1),
  notes: z.string().optional().default(''),
});

export const aiShoppingItemSchema = z.object({
  name: z.string().min(1),
  quantity: z.string().min(1),
  estimated_price: z.number().nonnegative().nullable(),
  purchased: z.boolean().default(false),
});

export const aiTimelinePhaseSchema = z.object({
  phase: z.string().min(1),
  duration: z.string().min(1),
  summary: z.string().min(1),
});

export const aiPlanTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  order_index: z.number().int().nonnegative(),
  estimated_duration: z.string().min(1),
  status: z.enum(['pending', 'completed']).default('pending'),
});

export const aiPlanResponseSchema = z.object({
  title: z.string().min(3).max(160),
  project_overview: z.string().min(10).max(2000),
  difficulty: z.enum(['Beginner', 'Moderate', 'Advanced']),
  estimated_duration: z.string().min(2).max(100),
  currency: z.string().min(3).max(10),
  budget: z.object({
    min_estimate: z.number().nonnegative(),
    max_estimate: z.number().nonnegative(),
    currency: z.string().min(3).max(10),
    disclaimer: z.string().min(5),
  }),
  materials: z.array(aiMaterialSchema).min(1),
  shopping_checklist: z.array(aiShoppingItemSchema).min(1),
  timeline: z.array(aiTimelinePhaseSchema).min(1),
  tasks: z.array(aiPlanTaskSchema).min(1),
  recommendations: z.array(z.string().min(1)).min(1),
});

export type GeneratedAIPlan = z.infer<typeof aiPlanResponseSchema>;
export type AIShoppingChecklistItem = z.infer<typeof aiShoppingItemSchema>;
export type AIMaterialItem = z.infer<typeof aiMaterialSchema>;
export type AITimelinePhase = z.infer<typeof aiTimelinePhaseSchema>;

export function parseAIPlanResponse(raw: unknown): GeneratedAIPlan {
  const result = aiPlanResponseSchema.safeParse(raw);
  if (!result.success) {
    throw new AppError(
      'AI returned an invalid plan format. Please try generating again.',
      'AI_VALIDATION_ERROR',
      502,
      result.error.flatten(),
    );
  }
  return result.data;
}

export function calculatePlanProgress(
  tasks: Array<{ is_completed: boolean }>,
): {
  total: number;
  completed: number;
  pending: number;
  percentage: number;
} {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.is_completed).length;
  const pending = total - completed;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { total, completed, pending, percentage };
}
