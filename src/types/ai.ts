import type { ComparisonPriority, CurrencyCode } from '@/lib/constants';

export interface ShoppingItem {
  id: string;
  name: string;
  estimated_cost?: number;
  quantity?: string;
  completed: boolean;
}

export interface PlanTaskItem {
  id: string;
  title: string;
  phase: string;
  is_completed: boolean;
}

export interface AIPlanDraft {
  id: string;
  title: string;
  description: string;
  currency: CurrencyCode;
  source_pin_ids: string[];
  shopping_items: ShoppingItem[];
  tasks: PlanTaskItem[];
  is_ai_connected: boolean;
}

export interface ComparisonDraft {
  id: string;
  title: string;
  pin_ids: string[];
  priority: ComparisonPriority;
  created_at: string;
}
