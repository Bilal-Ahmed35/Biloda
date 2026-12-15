import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Edit3,
  Sparkles,
  Clock,
} from 'lucide-react';
import { ROUTES } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import { calculatePlanProgress } from '@/lib/aiPlanSchema';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import {
  aiPlanService,
  type SavedAIPlanWithTasks,
  type SavedPlanTask,
} from '@/services/aiPlan.service';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';

export function AIPlanDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isConfigured } = useAuth();
  const { showToast } = useToast();

  const [plan, setPlan] = useState<SavedAIPlanWithTasks | null>(null);
  const [isLoading, setIsLoading] = useState(isConfigured);

  // Edit plan header
  const [isEditingHeader, setIsEditingHeader] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');

  // Add shopping item
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');
  const [newItemPrice, setNewItemPrice] = useState('');

  // Add task
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');

  const loadPlan = useCallback(async () => {
    if (!isConfigured || !id) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const found = await aiPlanService.getPlanById(id);
      setPlan(found);
      if (found) {
        setEditTitle(found.title);
        setEditDesc(found.description);
      }
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, id, showToast]);

  useEffect(() => {
    void loadPlan();
  }, [loadPlan]);

  if (isLoading) {
    return (
      <AppShell>
        <div className="mx-auto max-w-5xl space-y-4">
          <div className="h-44 rounded-3xl skeleton-shimmer" />
          <div className="h-72 rounded-3xl skeleton-shimmer" />
        </div>
      </AppShell>
    );
  }

  if (!plan) {
    return (
      <AppShell>
        <div className="mx-auto max-w-4xl">
          <Link
            to={ROUTES.AI_PLANNER}
            className="mb-4 inline-flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-sm font-semibold text-ink-secondary hover:bg-surface-muted hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to AI Planner
          </Link>
          <EmptyState
            icon={<Sparkles className="h-6 w-6" />}
            title="AI Action Plan not found"
            description="This plan does not exist or belongs to another account."
            action={
              <Link to={ROUTES.AI_PLANNER}>
                <Button>Open AI Planner</Button>
              </Link>
            }
          />
        </div>
      </AppShell>
    );
  }

  const progress = calculatePlanProgress(plan.tasks);

  const handleSaveHeader = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !editTitle.trim()) return;
    try {
      const updated = await aiPlanService.updatePlan(plan.id, user.id, {
        title: editTitle.trim(),
        description: editDesc.trim(),
      });
      setPlan((prev) =>
        prev ? { ...prev, title: updated.title, description: updated.description } : prev,
      );
      setIsEditingHeader(false);
      showToast('Plan details updated', 'success');
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleToggleShoppingItem = async (index: number) => {
    if (!user) return;
    const nextChecklist = plan.shopping_checklist.map((item, idx) =>
      idx === index ? { ...item, purchased: !item.purchased } : item,
    );
    setPlan((prev) => (prev ? { ...prev, shopping_checklist: nextChecklist } : prev));
    try {
      await aiPlanService.updatePlan(plan.id, user.id, {
        shopping_checklist: nextChecklist,
      });
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleAddShoppingItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !newItemName.trim()) return;
    const parsedPrice = newItemPrice.trim() ? Number(newItemPrice) : null;
    const nextChecklist = [
      ...plan.shopping_checklist,
      {
        name: newItemName.trim(),
        quantity: newItemQty.trim() || '1',
        estimated_price: parsedPrice !== null && !Number.isNaN(parsedPrice) ? parsedPrice : null,
        purchased: false,
      },
    ];
    try {
      await aiPlanService.updatePlan(plan.id, user.id, {
        shopping_checklist: nextChecklist,
      });
      setPlan((prev) => (prev ? { ...prev, shopping_checklist: nextChecklist } : prev));
      setNewItemName('');
      setNewItemQty('1');
      setNewItemPrice('');
      showToast('Item added to checklist', 'success');
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleRemoveShoppingItem = async (index: number) => {
    if (!user) return;
    const nextChecklist = plan.shopping_checklist.filter((_, idx) => idx !== index);
    try {
      await aiPlanService.updatePlan(plan.id, user.id, {
        shopping_checklist: nextChecklist,
      });
      setPlan((prev) => (prev ? { ...prev, shopping_checklist: nextChecklist } : prev));
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleToggleTask = async (task: SavedPlanTask) => {
    const nextCompleted = !task.is_completed;
    setPlan((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((t) =>
              t.id === task.id ? { ...t, is_completed: nextCompleted } : t,
            ),
          }
        : prev,
    );
    try {
      await aiPlanService.updateTask(task.id, { is_completed: nextCompleted });
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    try {
      const created = await aiPlanService.addTask(plan.id, {
        title: newTaskTitle.trim(),
        description: newTaskDesc.trim() || null,
        sort_order: plan.tasks.length,
      });
      setPlan((prev) => (prev ? { ...prev, tasks: [...prev.tasks, created] } : prev));
      setNewTaskTitle('');
      setNewTaskDesc('');
      showToast('Task added', 'success');
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await aiPlanService.deleteTask(taskId);
      setPlan((prev) =>
        prev ? { ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) } : prev,
      );
      showToast('Task removed', 'info');
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleMoveTask = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= plan.tasks.length) return;
    const reordered = [...plan.tasks];
    const [moved] = reordered.splice(index, 1);
    if (!moved) return;
    reordered.splice(targetIndex, 0, moved);

    const withOrder = reordered.map((t, idx) => ({ ...t, sort_order: idx }));
    setPlan((prev) => (prev ? { ...prev, tasks: withOrder } : prev));

    try {
      await Promise.all([
        aiPlanService.updateTask(withOrder[index]!.id, { sort_order: index }),
        aiPlanService.updateTask(withOrder[targetIndex]!.id, { sort_order: targetIndex }),
      ]);
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleDeletePlan = async () => {
    if (!user) return;
    try {
      await aiPlanService.deletePlan(plan.id, user.id);
      showToast('Plan deleted', 'info');
      navigate(ROUTES.AI_PLANNER);
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to={ROUTES.AI_PLANNER}
            className="inline-flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-sm font-semibold text-ink-secondary hover:bg-surface-muted hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            All AI Plans
          </Link>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Edit3 className="h-3.5 w-3.5" />}
              onClick={() => setIsEditingHeader((prev) => !prev)}
            >
              Edit Plan
            </Button>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Trash2 className="h-3.5 w-3.5 text-accent" />}
              onClick={() => void handleDeletePlan()}
            >
              Delete
            </Button>
          </div>
        </div>

        {/* Header & Progress */}
        <section className="rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8">
          {isEditingHeader ? (
            <form onSubmit={handleSaveHeader} className="space-y-4">
              <Input
                label="Plan Title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
              />
              <Textarea
                label="Project Overview"
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsEditingHeader(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Save Changes
                </Button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="neutral">{plan.difficulty}</Badge>
                {plan.estimated_duration ? (
                  <Badge variant="sage">
                    <Clock className="h-3 w-3" /> {plan.estimated_duration}
                  </Badge>
                ) : null}
                <Badge variant="amber">
                  Est. {plan.currency} {plan.estimated_budget_min?.toLocaleString() ?? '—'}–
                  {plan.estimated_budget_max?.toLocaleString() ?? '—'}
                </Badge>
              </div>
              <h1 className="mt-3 font-display text-2xl font-extrabold text-ink sm:text-3xl">
                {plan.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                {plan.description}
              </p>
              {plan.budget_notes ? (
                <p className="mt-2 text-xs text-muted">{plan.budget_notes}</p>
              ) : null}
            </>
          )}

          {/* Dynamic Progress Bar */}
          <div className="mt-6 border-t border-border pt-5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-ink">
                Progress: {progress.completed} of {progress.total} tasks completed (
                {progress.pending} remaining)
              </span>
              <span className="text-brand-sage">{progress.percentage}%</span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-brand-sage transition-all duration-300"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>
          </div>
        </section>

        {/* Tasks & Shopping Checklist */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Tasks */}
          <section className="space-y-4 rounded-3xl border border-border bg-surface p-6 shadow-card lg:col-span-7">
            <h2 className="font-display text-lg font-bold text-ink">
              Step-by-Step Tasks ({plan.tasks.length})
            </h2>

            <ul className="space-y-2.5">
              {plan.tasks.map((task, idx) => (
                <li
                  key={task.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-canvas p-3.5"
                >
                  <button
                    type="button"
                    onClick={() => void handleToggleTask(task)}
                    className="flex items-start gap-3 text-left"
                  >
                    {task.is_completed ? (
                      <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-brand-sage" />
                    ) : (
                      <Square className="mt-0.5 h-5 w-5 shrink-0 text-muted" />
                    )}
                    <div>
                      <p
                        className={`text-sm font-bold ${
                          task.is_completed ? 'line-through text-muted' : 'text-ink'
                        }`}
                      >
                        {idx + 1}. {task.title}
                      </p>
                      {task.description ? (
                        <p className="mt-0.5 text-xs text-ink-secondary">{task.description}</p>
                      ) : null}
                      {task.estimated_duration ? (
                        <span className="mt-1 inline-block text-[11px] font-medium text-muted">
                          Est. {task.estimated_duration}
                        </span>
                      ) : null}
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => void handleMoveTask(idx, -1)}
                      aria-label="Move task up"
                      className="rounded-full p-1 text-muted hover:bg-surface-muted disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === plan.tasks.length - 1}
                      onClick={() => void handleMoveTask(idx, 1)}
                      aria-label="Move task down"
                      className="rounded-full p-1 text-muted hover:bg-surface-muted disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteTask(task.id)}
                      aria-label="Delete task"
                      className="rounded-full p-1 text-muted hover:text-accent"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <form onSubmit={handleAddTask} className="space-y-2 border-t border-border pt-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Add new task..."
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                />
                <Button type="submit" variant="secondary" leftIcon={<Plus className="h-4 w-4" />}>
                  Add
                </Button>
              </div>
              <Input
                placeholder="Optional task notes"
                value={newTaskDesc}
                onChange={(e) => setNewTaskDesc(e.target.value)}
              />
            </form>
          </section>

          {/* Shopping Checklist */}
          <section className="space-y-4 rounded-3xl border border-border bg-surface p-6 shadow-card lg:col-span-5">
            <h2 className="font-display text-lg font-bold text-ink">
              Shopping Checklist ({plan.shopping_checklist.filter((i) => i.purchased).length}/
              {plan.shopping_checklist.length})
            </h2>

            <ul className="space-y-2">
              {plan.shopping_checklist.map((item, idx) => (
                <li
                  key={`${item.name}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-canvas px-3 py-2.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => void handleToggleShoppingItem(idx)}
                    className="flex items-center gap-2.5 text-left"
                  >
                    {item.purchased ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-brand-sage" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-muted" />
                    )}
                    <div>
                      <span
                        className={`font-semibold ${
                          item.purchased ? 'line-through text-muted' : 'text-ink'
                        }`}
                      >
                        {item.name}
                      </span>
                      <span className="ml-1.5 text-muted">({item.quantity})</span>
                      {item.estimated_price !== null ? (
                        <span className="block text-[11px] text-muted">
                          ~{plan.currency} {item.estimated_price.toLocaleString()} (approx.)
                        </span>
                      ) : null}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRemoveShoppingItem(idx)}
                    aria-label="Remove item"
                    className="text-muted hover:text-accent"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>

            <form
              onSubmit={handleAddShoppingItem}
              className="space-y-2 border-t border-border pt-4"
            >
              <Input
                placeholder="Item name..."
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="Qty (e.g. 2)"
                  value={newItemQty}
                  onChange={(e) => setNewItemQty(e.target.value)}
                />
                <Input
                  placeholder={`Approx ${plan.currency}`}
                  type="number"
                  min="0"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                variant="secondary"
                className="w-full"
                leftIcon={<Plus className="h-4 w-4" />}
              >
                Add Shopping Item
              </Button>
            </form>
          </section>
        </div>

        {/* Timeline & Materials */}
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-3xl border border-border bg-surface p-6 shadow-card">
            <h2 className="font-display text-base font-bold text-ink">Project Timeline</h2>
            <div className="mt-4 space-y-3">
              {plan.timeline.map((phase, idx) => (
                <div key={idx} className="rounded-2xl border border-border bg-canvas p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-ink">{phase.phase}</span>
                    <Badge variant="neutral">{phase.duration}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">{phase.summary}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-surface p-6 shadow-card">
            <h2 className="font-display text-base font-bold text-ink">
              Materials &amp; Recommendations
            </h2>
            <div className="mt-4 space-y-2">
              {plan.materials.map((mat, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl border border-border bg-canvas px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-ink">{mat.name}</span>
                  <span className="text-muted">{mat.quantity}</span>
                </div>
              ))}
            </div>
            {plan.recommendations.length > 0 ? (
              <ul className="mt-4 space-y-2 border-t border-border pt-4">
                {plan.recommendations.map((rec, idx) => (
                  <li key={idx} className="text-xs text-ink-secondary">
                    • {rec}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
