import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetSupabaseClient = vi.fn();
let mockIsConfigured = true;

vi.mock('@/lib/supabase', () => ({
  get isSupabaseConfigured() {
    return mockIsConfigured;
  },
  getSupabaseClient: () => mockGetSupabaseClient(),
  supabase: null,
}));

import {
  aiPlanRequestSchema,
  calculatePlanProgress,
  parseAIPlanResponse,
} from '@/lib/aiPlanSchema';
import { aiPlanService } from '@/services/aiPlan.service';

const VALID_PLAN_PAYLOAD = {
  title: 'Warm Japandi Bedroom Refresh',
  project_overview: 'Transform your bedroom using warm white oak, oatmeal linen, and ambient lighting.',
  difficulty: 'Moderate' as const,
  estimated_duration: '3 weeks',
  currency: 'PKR',
  budget: {
    min_estimate: 85000,
    max_estimate: 125000,
    currency: 'PKR',
    disclaimer: 'Approximate AI estimate only; verify local market prices.',
  },
  materials: [{ name: 'Limewash Paint', quantity: '4 liters', notes: 'Warm sand tone' }],
  shopping_checklist: [
    { name: 'Oatmeal Linen Duvet Set', quantity: '1 set', estimated_price: 22000, purchased: false },
  ],
  timeline: [
    { phase: 'Week 1: Prep & Purchase', duration: '1 week', summary: 'Order materials and prep walls.' },
  ],
  tasks: [
    {
      title: 'Measure wall and bed frame clearance',
      description: 'Confirm dimensions before purchasing headboard.',
      order_index: 0,
      estimated_duration: '1 hour',
      status: 'pending' as const,
    },
  ],
  recommendations: ['Use 2700K warm LED bulbs in bedside sconces.'],
};

describe('Phase 6: AI Idea-to-Action Planner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsConfigured = true;
  });

  it('validates AI request schema with PKR default and Pin count bounds', () => {
    const parsed = aiPlanRequestSchema.parse({
      pinIds: ['11111111-1111-1111-1111-111111111111'],
    });
    expect(parsed.currency).toBe('PKR');

    expect(() => aiPlanRequestSchema.parse({ pinIds: [] })).toThrow();
  });

  it('validates Gemini response JSON strictly and rejects malformed responses', () => {
    const valid = parseAIPlanResponse(VALID_PLAN_PAYLOAD);
    expect(valid.title).toBe('Warm Japandi Bedroom Refresh');

    expect(() => parseAIPlanResponse({ title: 'Broken' })).toThrow(/invalid plan format/i);
  });

  it('calculates dynamic task progress accurately', () => {
    expect(calculatePlanProgress([])).toEqual({
      total: 0,
      completed: 0,
      pending: 0,
      percentage: 0,
    });
    expect(
      calculatePlanProgress([
        { is_completed: true },
        { is_completed: false },
        { is_completed: true },
      ]),
    ).toEqual({
      total: 3,
      completed: 2,
      pending: 1,
      percentage: 67,
    });
  });

  it('invokes generate-ai-plan Edge Function and validates returned plan', async () => {
    const invoke = vi.fn().mockResolvedValue({
      data: { plan: VALID_PLAN_PAYLOAD },
      error: null,
    });
    mockGetSupabaseClient.mockReturnValue({ functions: { invoke } });

    const plan = await aiPlanService.generatePlan({
      pinIds: ['11111111-1111-1111-1111-111111111111'],
      currency: 'PKR',
    });

    expect(invoke).toHaveBeenCalledWith('generate-ai-plan', expect.any(Object));
    expect(plan.currency).toBe('PKR');
  });

  it('rejects invalid AI output from Edge Function without saving', async () => {
    const invoke = vi.fn().mockResolvedValue({
      data: { plan: { title: 'Incomplete' } },
      error: null,
    });
    mockGetSupabaseClient.mockReturnValue({ functions: { invoke } });

    await expect(
      aiPlanService.generatePlan({
        pinIds: ['11111111-1111-1111-1111-111111111111'],
        currency: 'PKR',
      }),
    ).rejects.toThrow(/invalid plan format/i);
  });

  it('saves plan and tasks to ai_plans and plan_tasks tables', async () => {
    const savedPlanRow = { id: 'plan-1', user_id: 'user-1', title: VALID_PLAN_PAYLOAD.title };
    const savedTasks = [{ id: 'task-1', plan_id: 'plan-1', title: 'Step 1', is_completed: false }];

    const planSingle = vi.fn().mockResolvedValue({ data: savedPlanRow, error: null });
    const planSelect = vi.fn(() => ({ single: planSingle }));
    const planInsert = vi.fn(() => ({ select: planSelect }));

    const taskOrder = vi.fn().mockResolvedValue({ data: savedTasks, error: null });
    const taskSelect = vi.fn(() => ({ order: taskOrder }));
    const taskInsert = vi.fn(() => ({ select: taskSelect }));

    mockGetSupabaseClient.mockReturnValue({
      from: vi.fn((table: string) =>
        table === 'ai_plans' ? { insert: planInsert } : { insert: taskInsert },
      ),
    });

    const saved = await aiPlanService.savePlan(
      'user-1',
      VALID_PLAN_PAYLOAD,
      ['11111111-1111-1111-1111-111111111111'],
    );
    expect(saved.id).toBe('plan-1');
    expect(saved.tasks).toHaveLength(1);
  });

  it('verifies Edge Function security controls (JWT auth, GEMINI_API_KEY, private Pin signed URLs)', () => {
    const fnPath = path.resolve(
      __dirname,
      '../../supabase/functions/generate-ai-plan/index.ts',
    );
    const fnCode = fs.readFileSync(fnPath, 'utf8');
    expect(fnCode).toContain("Deno.env.get('GEMINI_API_KEY')");
    expect(fnCode).toContain('supabase.auth.getUser()');
    expect(fnCode).toContain('pin.is_private && pin.user_id !== user.id');
    expect(fnCode).toContain("createSignedUrl(pin.image_path, 120)");
    expect(fnCode).toContain('aiPlanResponseSchema.safeParse');
  });
});
