import { AppError } from '@/lib/errors';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import { validateOrThrow } from '@/lib/validators';
import {
  aiPlanRequestSchema,
  parseAIPlanResponse,
  type AIShoppingChecklistItem,
  type AIMaterialItem,
  type AITimelinePhase,
  type GeneratedAIPlan,
} from '@/lib/aiPlanSchema';

export interface SavedPlanTask {
  id: string;
  plan_id: string;
  title: string;
  description: string | null;
  phase: string;
  estimated_duration: string | null;
  is_completed: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface SavedAIPlan {
  id: string;
  user_id: string;
  board_id: string | null;
  source_pin_ids: string[];
  title: string;
  description: string;
  difficulty: string;
  estimated_duration: string | null;
  currency: string;
  estimated_budget_min: number | null;
  estimated_budget_max: number | null;
  budget_notes: string | null;
  materials: AIMaterialItem[];
  shopping_checklist: AIShoppingChecklistItem[];
  timeline: AITimelinePhase[];
  recommendations: string[];
  created_at: string;
  updated_at: string;
}

export interface SavedAIPlanWithTasks extends SavedAIPlan {
  tasks: SavedPlanTask[];
}

export const aiPlanService = {
  async generatePlan(input: {
    pinIds: string[];
    boardId?: string | null;
    currency: string;
    instructions?: string;
  }): Promise<GeneratedAIPlan> {
    if (!isSupabaseConfigured) {
      throw new AppError(
        'Supabase is not configured. Configure .env and deploy generate-ai-plan with GEMINI_API_KEY.',
        'AI_NOT_CONFIGURED',
        503,
      );
    }

    const parsed = validateOrThrow(aiPlanRequestSchema, input);
    const client = getSupabaseClient();

    const { data, error } = await client.functions.invoke('generate-ai-plan', {
      body: parsed,
    });

    if (error) {
      const msg = error.message || 'Failed to invoke AI planner.';
      if (msg.includes('GEMINI_API_KEY') || msg.includes('AI_NOT_CONFIGURED')) {
        throw new AppError(
          'GEMINI_API_KEY is not configured in Supabase Edge Function secrets.',
          'AI_NOT_CONFIGURED',
          503,
        );
      }
      throw new AppError(msg, 'UNKNOWN_ERROR');
    }

    const payload = data as { plan?: unknown; error?: string; code?: string } | null;
    if (!payload || payload.error) {
      const code = payload?.code === 'AI_NOT_CONFIGURED' ? 'AI_NOT_CONFIGURED' : 'UNKNOWN_ERROR';
      throw new AppError(payload?.error ?? 'AI plan generation failed.', code);
    }

    return parseAIPlanResponse(payload.plan);
  },

  async savePlan(
    userId: string,
    generated: GeneratedAIPlan,
    sourcePinIds: string[],
    boardId?: string | null,
  ): Promise<SavedAIPlanWithTasks> {
    const validated = parseAIPlanResponse(generated);
    const client = getSupabaseClient();

    const { data: planRow, error: planError } = await client
      .from('ai_plans')
      .insert({
        user_id: userId,
        board_id: boardId || null,
        source_pin_ids: sourcePinIds,
        title: validated.title,
        description: validated.project_overview,
        difficulty: validated.difficulty,
        estimated_duration: validated.estimated_duration,
        currency: validated.currency,
        estimated_budget_min: validated.budget.min_estimate,
        estimated_budget_max: validated.budget.max_estimate,
        budget_notes: validated.budget.disclaimer,
        materials: validated.materials,
        shopping_checklist: validated.shopping_checklist,
        timeline: validated.timeline,
        recommendations: validated.recommendations,
      })
      .select('*')
      .single();

    if (planError || !planRow) {
      throw new AppError(planError?.message ?? 'Failed to save AI plan.', 'UNKNOWN_ERROR');
    }

    const tasksPayload = validated.tasks.map((task, idx) => ({
      plan_id: (planRow as SavedAIPlan).id,
      title: task.title,
      description: task.description,
      phase: validated.timeline[0]?.phase ?? 'Implementation',
      estimated_duration: task.estimated_duration,
      is_completed: task.status === 'completed',
      sort_order: task.order_index ?? idx,
    }));

    const { data: taskRows, error: tasksError } = await client
      .from('plan_tasks')
      .insert(tasksPayload)
      .select('*')
      .order('sort_order', { ascending: true });

    if (tasksError) {
      throw new AppError(tasksError.message, 'UNKNOWN_ERROR');
    }

    return {
      ...(planRow as SavedAIPlan),
      tasks: (taskRows ?? []) as SavedPlanTask[],
    };
  },

  async listUserPlans(userId: string): Promise<SavedAIPlan[]> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('ai_plans')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }
    return (data ?? []) as SavedAIPlan[];
  },

  async getPlanById(planId: string): Promise<SavedAIPlanWithTasks | null> {
    const client = getSupabaseClient();
    const { data: plan, error: planError } = await client
      .from('ai_plans')
      .select('*')
      .eq('id', planId)
      .maybeSingle();

    if (planError) {
      throw new AppError(planError.message, 'UNKNOWN_ERROR');
    }
    if (!plan) return null;

    const { data: tasks, error: tasksError } = await client
      .from('plan_tasks')
      .select('*')
      .eq('plan_id', planId)
      .order('sort_order', { ascending: true });

    if (tasksError) {
      throw new AppError(tasksError.message, 'UNKNOWN_ERROR');
    }

    return {
      ...(plan as SavedAIPlan),
      tasks: (tasks ?? []) as SavedPlanTask[],
    };
  },

  async updatePlan(
    planId: string,
    userId: string,
    updates: Partial<{
      title: string;
      description: string;
      shopping_checklist: AIShoppingChecklistItem[];
      estimated_budget_min: number | null;
      estimated_budget_max: number | null;
    }>,
  ): Promise<SavedAIPlan> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('ai_plans')
      .update(updates)
      .eq('id', planId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error || !data) {
      throw new AppError(error?.message ?? 'Failed to update AI plan.', 'FORBIDDEN', 403);
    }
    return data as SavedAIPlan;
  },

  async deletePlan(planId: string, userId: string): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client
      .from('ai_plans')
      .delete()
      .eq('id', planId)
      .eq('user_id', userId);

    if (error) {
      throw new AppError(error.message, 'FORBIDDEN', 403);
    }
  },

  async addTask(
    planId: string,
    input: {
      title: string;
      description?: string | null;
      phase?: string;
      estimated_duration?: string | null;
      sort_order: number;
    },
  ): Promise<SavedPlanTask> {
    const cleanTitle = input.title.trim();
    if (!cleanTitle) {
      throw new AppError('Task title is required.', 'VALIDATION_ERROR', 400);
    }
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('plan_tasks')
      .insert({
        plan_id: planId,
        title: cleanTitle,
        description: input.description?.trim() || null,
        phase: input.phase?.trim() || 'Implementation',
        estimated_duration: input.estimated_duration?.trim() || null,
        sort_order: input.sort_order,
        is_completed: false,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new AppError(error?.message ?? 'Failed to add task.', 'UNKNOWN_ERROR');
    }
    return data as SavedPlanTask;
  },

  async updateTask(
    taskId: string,
    updates: Partial<{
      title: string;
      description: string | null;
      is_completed: boolean;
      sort_order: number;
      estimated_duration: string | null;
    }>,
  ): Promise<SavedPlanTask> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('plan_tasks')
      .update(updates)
      .eq('id', taskId)
      .select('*')
      .single();

    if (error || !data) {
      throw new AppError(error?.message ?? 'Failed to update task.', 'FORBIDDEN', 403);
    }
    return data as SavedPlanTask;
  },

  async deleteTask(taskId: string): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client.from('plan_tasks').delete().eq('id', taskId);
    if (error) {
      throw new AppError(error.message, 'FORBIDDEN', 403);
    }
  },
};
