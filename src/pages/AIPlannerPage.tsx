import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Check,
  X,
  Trash2,
  BookmarkCheck,
  Clock,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { ROUTES, SUPPORTED_CURRENCIES, type CurrencyCode } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import type { GeneratedAIPlan } from '@/lib/aiPlanSchema';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { useToast } from '@/hooks/useToast';
import { boardService } from '@/services/board.service';
import { pinService } from '@/services/pin.service';
import { aiPlanService, type SavedAIPlan } from '@/services/aiPlan.service';
import type { BoardWithPreview } from '@/types/board';
import type { PinWithCreator } from '@/types/pin';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Badge } from '@/components/ui/Badge';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { EmptyState } from '@/components/ui/EmptyState';

export function AIPlannerPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialBoardId = searchParams.get('board') ?? '';
  const { user, isConfigured } = useAuth();
  const { boards: demoBoards, pins: demoPins } = useDemoState();
  const { showToast } = useToast();

  const [liveBoards, setLiveBoards] = useState<BoardWithPreview[]>([]);
  const [liveSavedPins, setLiveSavedPins] = useState<PinWithCreator[]>([]);
  const [savedPlans, setSavedPlans] = useState<SavedAIPlan[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(isConfigured);

  const [selectedBoardId, setSelectedBoardId] = useState(initialBoardId || 'all-saved');
  const [selectedPinIds, setSelectedPinIds] = useState<string[]>([]);
  const [currency, setCurrency] = useState<CurrencyCode>('PKR');
  const [instructions, setInstructions] = useState('');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [generatedPlan, setGeneratedPlan] = useState<GeneratedAIPlan | null>(null);

  const loadPlannerData = useCallback(async () => {
    if (!isConfigured || !user) {
      setIsLoadingData(false);
      return;
    }
    setIsLoadingData(true);
    try {
      const [userBoards, userSavedPins, userPlans] = await Promise.all([
        boardService.listUserBoards(user.id, true),
        pinService.listSavedPinsForUser(user.id),
        aiPlanService.listUserPlans(user.id),
      ]);
      setLiveBoards(userBoards);
      setLiveSavedPins(userSavedPins);
      setSavedPlans(userPlans);
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    } finally {
      setIsLoadingData(false);
    }
  }, [isConfigured, user, showToast]);

  useEffect(() => {
    void loadPlannerData();
  }, [loadPlannerData]);

  const boards = isConfigured ? liveBoards : demoBoards;
  const allAvailablePins = useMemo(() => {
    if (!isConfigured) return demoPins;
    return liveSavedPins;
  }, [isConfigured, demoPins, liveSavedPins]);

  const boardPins = useMemo(() => {
    if (selectedBoardId === 'all-saved') return allAvailablePins;
    const board = boards.find((b) => b.id === selectedBoardId);
    if (!board) return allAvailablePins;
    return allAvailablePins.filter((p) => board.pin_ids.includes(p.id));
  }, [boards, allAvailablePins, selectedBoardId]);

  const selectedPins = useMemo(
    () => allAvailablePins.filter((p) => selectedPinIds.includes(p.id)),
    [allAvailablePins, selectedPinIds],
  );

  const togglePin = (pinId: string) => {
    setSelectedPinIds((prev) => {
      if (prev.includes(pinId)) return prev.filter((id) => id !== pinId);
      if (prev.length >= 12) {
        showToast('You can select up to 12 Pins per AI plan.', 'info');
        return prev;
      }
      return [...prev, pinId];
    });
  };

  const handleGenerate = async () => {
    setGenError(null);
    if (selectedPinIds.length === 0) {
      showToast('Select at least 1 Pin to generate a plan.', 'error');
      return;
    }
    setIsGenerating(true);
    try {
      const result = await aiPlanService.generatePlan({
        pinIds: selectedPinIds,
        boardId: selectedBoardId !== 'all-saved' ? selectedBoardId : null,
        currency,
        instructions: instructions.trim() || undefined,
      });
      setGeneratedPlan(result);
      showToast('AI Action Plan generated! Review and save it below.', 'success');
    } catch (err) {
      setGenError(normalizeError(err).message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSavePlan = async () => {
    if (!generatedPlan || !user) return;
    setIsSaving(true);
    try {
      const saved = await aiPlanService.savePlan(
        user.id,
        generatedPlan,
        selectedPinIds,
        selectedBoardId !== 'all-saved' ? selectedBoardId : null,
      );
      showToast('AI Action Plan saved!', 'success');
      navigate(`/ai-planner/${saved.id}`);
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSavedPlan = async (planId: string) => {
    if (!user) return;
    try {
      await aiPlanService.deletePlan(planId, user.id);
      setSavedPlans((prev) => prev.filter((p) => p.id !== planId));
      showToast('Plan deleted', 'info');
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="accent">Innovative Feature 1</Badge>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-ink sm:text-3xl">
              AI Idea-to-Action Planner
            </h1>
            <p className="mt-1 text-sm text-muted">
              Select saved Pins from your Boards to turn visual inspiration into materials,
              shopping checklists, approximate budgets, timelines, and tracked tasks.
            </p>
          </div>
          <Link to={ROUTES.BOARDS}>
            <Button variant="secondary" size="sm">
              Manage Boards
            </Button>
          </Link>
        </div>

        {/* Pin Selection & Configuration */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-3xl border border-border bg-surface p-6 shadow-card lg:col-span-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-display text-base font-bold text-ink">
                1. Select Saved Pins
              </h2>
              <div className="w-full sm:w-56">
                <Select
                  aria-label="Filter by Board"
                  value={selectedBoardId}
                  onChange={(e) => setSelectedBoardId(e.target.value)}
                >
                  <option value="all-saved">All Saved Pins ({allAvailablePins.length})</option>
                  {boards.map((board) => (
                    <option key={board.id} value={board.id}>
                      {board.title} ({board.pin_count})
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {isLoadingData ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-40 rounded-2xl skeleton-shimmer" />
                ))}
              </div>
            ) : boardPins.length === 0 ? (
              <EmptyState
                icon={<Layers className="h-6 w-6" />}
                title="No saved Pins available"
                description="Save Pins to a Board first, then select them here to generate an AI Action Plan."
                action={
                  <Link to={ROUTES.HOME}>
                    <Button size="sm">Browse Home Feed</Button>
                  </Link>
                }
              />
            ) : (
              <div className="grid max-h-[420px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3">
                {boardPins.map((pin) => {
                  const isSelected = selectedPinIds.includes(pin.id);
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => togglePin(pin.id)}
                      className={`group relative overflow-hidden rounded-2xl border-2 text-left transition-all ${
                        isSelected
                          ? 'border-accent ring-2 ring-accent/20'
                          : 'border-transparent hover:border-border'
                      }`}
                    >
                      <img
                        src={pin.image_url}
                        alt={pin.title}
                        className="h-36 w-full object-cover"
                      />
                      <div className="absolute right-2 top-2">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold shadow ${
                            isSelected
                              ? 'bg-accent text-white'
                              : 'bg-surface/90 text-ink-secondary'
                          }`}
                        >
                          {isSelected ? <Check className="h-3.5 w-3.5" /> : '+'}
                        </span>
                      </div>
                      <p className="truncate bg-surface px-2.5 py-2 text-xs font-semibold text-ink">
                        {pin.title}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Pins & Generate Controls */}
          <div className="flex flex-col justify-between space-y-5 rounded-3xl border border-border bg-surface p-6 shadow-card lg:col-span-5">
            <div className="space-y-4">
              <h2 className="font-display text-base font-bold text-ink">
                2. Selected Inspiration ({selectedPins.length}/12)
              </h2>

              {selectedPins.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-border p-4 text-xs text-muted">
                  Click any Pin on the left to include its image and metadata in your AI plan.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {selectedPins.map((pin) => (
                    <div
                      key={pin.id}
                      className="inline-flex items-center gap-2 rounded-pill border border-border bg-canvas py-1 pl-1 pr-2.5 text-xs font-medium text-ink"
                    >
                      <img
                        src={pin.image_url}
                        alt=""
                        className="h-6 w-6 rounded-full object-cover"
                      />
                      <span className="max-w-[140px] truncate">{pin.title}</span>
                      <button
                        type="button"
                        onClick={() => togglePin(pin.id)}
                        aria-label={`Remove ${pin.title}`}
                        className="text-muted hover:text-accent"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <Select
                label="Preferred Budget Currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </Select>

              <Textarea
                label="Additional Instructions (optional)"
                placeholder="e.g. Keep it renter-friendly, focus on warm lighting, budget under 150,000 PKR..."
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
              />
            </div>

            <div className="space-y-3">
              <Button
                className="w-full"
                size="lg"
                isLoading={isGenerating}
                leftIcon={<Sparkles className="h-4 w-4" />}
                onClick={() => void handleGenerate()}
              >
                {isGenerating ? 'Analyzing Pins with Gemini...' : 'Generate AI Action Plan'}
              </Button>
              <p className="text-[11px] text-muted">
                Note: AI-generated budgets are approximate estimates, not verified live market
                prices.
              </p>
            </div>
          </div>
        </div>

        {genError ? (
          <ErrorBanner title="AI Plan Generation Error" message={genError} />
        ) : null}

        {/* Generated Plan Preview */}
        {generatedPlan ? (
          <section className="space-y-6 rounded-3xl border-2 border-accent/25 bg-surface p-6 shadow-modal sm:p-8">
            <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="accent">Generated Plan Preview</Badge>
                  <Badge variant="neutral">{generatedPlan.difficulty}</Badge>
                  <Badge variant="sage">
                    <Clock className="h-3 w-3" /> {generatedPlan.estimated_duration}
                  </Badge>
                </div>
                <h2 className="mt-2 font-display text-2xl font-extrabold text-ink">
                  {generatedPlan.title}
                </h2>
                <p className="mt-1.5 text-sm text-ink-secondary">
                  {generatedPlan.project_overview}
                </p>
              </div>
              <Button
                size="lg"
                isLoading={isSaving}
                leftIcon={<BookmarkCheck className="h-4 w-4" />}
                onClick={() => void handleSavePlan()}
              >
                Save Plan
              </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-canvas p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Approximate Budget
                </p>
                <p className="mt-1 font-display text-xl font-extrabold text-ink">
                  {generatedPlan.budget.currency}{' '}
                  {generatedPlan.budget.min_estimate.toLocaleString()} –{' '}
                  {generatedPlan.budget.max_estimate.toLocaleString()}
                </p>
                <p className="mt-1 text-[11px] text-muted">{generatedPlan.budget.disclaimer}</p>
              </div>

              <div className="rounded-2xl border border-border bg-canvas p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Materials &amp; Shopping
                </p>
                <p className="mt-1 font-display text-xl font-extrabold text-ink">
                  {generatedPlan.materials.length} materials ·{' '}
                  {generatedPlan.shopping_checklist.length} items
                </p>
                <p className="mt-1 text-xs text-ink-secondary">
                  Save the plan to check off items and add custom supplies.
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-canvas p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">
                  Actionable Tasks
                </p>
                <p className="mt-1 font-display text-xl font-extrabold text-ink">
                  {generatedPlan.tasks.length} step-by-step tasks
                </p>
                <p className="mt-1 text-xs text-ink-secondary">
                  Across {generatedPlan.timeline.length} timeline phases.
                </p>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="font-display text-sm font-bold text-ink">
                  Step-by-Step Tasks Preview
                </h3>
                <ul className="mt-3 space-y-2">
                  {generatedPlan.tasks.map((t, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-border bg-canvas p-3 text-xs"
                    >
                      <span className="font-bold text-ink">
                        {idx + 1}. {t.title}
                      </span>{' '}
                      <span className="text-muted">({t.estimated_duration})</span>
                      <p className="mt-1 text-ink-secondary">{t.description}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-ink">Recommendations</h3>
                <ul className="mt-3 space-y-2">
                  {generatedPlan.recommendations.map((rec, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-border bg-canvas p-3 text-xs text-ink-secondary"
                    >
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        ) : null}

        {/* Saved Plans List */}
        {isConfigured ? (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-extrabold text-ink">
              Your Saved AI Plans ({savedPlans.length})
            </h2>
            {savedPlans.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="h-6 w-6" />}
                title="No saved AI plans yet"
                description="Generate and save an AI Action Plan above to track tasks, budgets, and shopping checklists."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {savedPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className="flex flex-col justify-between rounded-3xl border border-border bg-surface p-5 shadow-card"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="neutral">{plan.difficulty}</Badge>
                        <button
                          type="button"
                          onClick={() => void handleDeleteSavedPlan(plan.id)}
                          aria-label={`Delete ${plan.title}`}
                          className="rounded-full p-1 text-muted hover:bg-surface-muted hover:text-accent"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <h3 className="mt-3 font-display text-base font-bold text-ink">
                        {plan.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">
                        {plan.description}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                      <span className="text-xs font-semibold text-muted">
                        {plan.currency}{' '}
                        {plan.estimated_budget_min?.toLocaleString() ?? '—'}–
                        {plan.estimated_budget_max?.toLocaleString() ?? '—'}
                      </span>
                      <Link to={`/ai-planner/${plan.id}`}>
                        <Button
                          variant="secondary"
                          size="sm"
                          rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                        >
                          Open Plan
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}
