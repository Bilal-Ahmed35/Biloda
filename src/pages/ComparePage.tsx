import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { GitCompare, Check, Info } from 'lucide-react';
import {
  COMPARISON_PRIORITIES,
  ROUTES,
  type ComparisonPriority,
} from '@/lib/constants';
import { useDemoState } from '@/context/DemoStateContext';
import { useToast } from '@/hooks/useToast';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';

export function ComparePage() {
  const [searchParams] = useSearchParams();
  const { pins } = useDemoState();
  const { showToast } = useToast();

  const preselected = searchParams.get('pins')?.split(',').filter(Boolean) ?? [];
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    preselected.length >= 2
      ? preselected.slice(0, 4)
      : pins.slice(0, 2).map((p) => p.id),
  );
  const [priority, setPriority] = useState<ComparisonPriority>('most_practical');
  const [aiStatusNotice, setAiStatusNotice] = useState(false);

  const selectedPins = useMemo(
    () => pins.filter((p) => selectedIds.includes(p.id)).slice(0, 4),
    [pins, selectedIds],
  );

  const togglePin = (pinId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(pinId)) {
        return prev.filter((id) => id !== pinId);
      }
      if (prev.length >= 4) {
        showToast('You can compare up to 4 Pins at a time.', 'info');
        return prev;
      }
      return [...prev, pinId];
    });
  };

  const handleRunComparison = () => {
    if (selectedPins.length < 2) {
      showToast('Select at least 2 Pins to compare.', 'error');
      return;
    }
    setAiStatusNotice(true);
    showToast(
      'AI comparison connects to Google Gemini via Supabase Edge Functions in Phase 7.',
      'info',
    );
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <Badge variant="amber">Innovative Feature 2</Badge>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-ink sm:text-3xl">
              Smart Pin Comparison
            </h1>
            <p className="mt-1 text-sm text-muted">
              Select 2 to 4 Pins to compare extracted metadata side-by-side and receive
              priority-based AI recommendations.
            </p>
          </div>
          <Link to={ROUTES.SAVED_COMPARISONS}>
            <Button variant="secondary" size="sm">
              Saved Comparisons
            </Button>
          </Link>
        </div>

        {/* Picker */}
        <div className="rounded-3xl border border-border bg-surface p-6 shadow-card">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                Select 2–4 Pins ({selectedPins.length}/4 selected)
              </h2>
              <p className="text-xs text-muted">Click Pins below to add or remove them.</p>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-56">
                <Select
                  label="Decision Priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as ComparisonPriority)}
                >
                  {COMPARISON_PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </Select>
              </div>
              <Button
                leftIcon={<GitCompare className="h-4 w-4" />}
                onClick={handleRunComparison}
              >
                Compare Selected Pins
              </Button>
            </div>
          </div>

          <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
            {pins
              .filter((p) => !p.is_private)
              .slice(0, 8)
              .map((pin) => {
                const isSelected = selectedIds.includes(pin.id);
                return (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => togglePin(pin.id)}
                    className={`relative w-36 shrink-0 overflow-hidden rounded-2xl border-2 text-left transition-all ${
                      isSelected
                        ? 'border-accent ring-2 ring-accent/20'
                        : 'border-border hover:border-ink/40'
                    }`}
                  >
                    <img
                      src={pin.image_url}
                      alt={pin.title}
                      className="h-28 w-full object-cover"
                    />
                    <span
                      className={`absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                        isSelected ? 'bg-accent text-white' : 'bg-surface/90 text-ink'
                      }`}
                    >
                      {isSelected ? <Check className="h-3 w-3" /> : '+'}
                    </span>
                    <p className="truncate bg-surface px-2 py-1.5 text-[11px] font-semibold text-ink">
                      {pin.title}
                    </p>
                  </button>
                );
              })}
          </div>
        </div>

        {aiStatusNotice ? (
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-brand-amber/30 bg-amber-50/70 p-4 text-sm text-ink"
          >
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-amber" />
            <div>
              <p className="font-bold">Gemini AI Comparison Not Connected Yet (Phase 3 UI)</p>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Below is the live side-by-side comparison of extracted Pin data. In Phase 7,{' '}
                <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px]">
                  compare-pins
                </code>{' '}
                will analyze the Pin images and metadata with Gemini to populate pros, cons,
                material differences, and a priority recommendation.
              </p>
            </div>
          </div>
        ) : null}

        {/* Side-by-Side Comparison Matrix */}
        {selectedPins.length >= 2 ? (
          <div className="overflow-x-auto rounded-3xl border border-border bg-surface shadow-card">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-canvas">
                  <th className="w-40 p-4 font-display text-xs font-bold uppercase tracking-wider text-muted">
                    Feature
                  </th>
                  {selectedPins.map((pin, idx) => (
                    <th key={pin.id} className="p-4 align-top">
                      <img
                        src={pin.image_url}
                        alt={pin.title}
                        className="h-40 w-full rounded-2xl object-cover"
                      />
                      <p className="mt-2 font-display text-sm font-bold text-ink">
                        Pin {idx + 1}: {pin.title}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="p-4 text-xs font-bold text-ink">Category</td>
                  {selectedPins.map((pin) => (
                    <td key={pin.id} className="p-4 text-xs text-ink-secondary">
                      <Badge variant="neutral">{pin.category}</Badge>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-bold text-ink">Description</td>
                  {selectedPins.map((pin) => (
                    <td key={pin.id} className="p-4 text-xs leading-relaxed text-ink-secondary">
                      {pin.description ?? 'No description provided.'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-bold text-ink">Tags</td>
                  {selectedPins.map((pin) => (
                    <td key={pin.id} className="p-4">
                      <div className="flex flex-wrap gap-1">
                        {pin.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-pill bg-surface-muted px-2 py-0.5 text-[11px] text-ink-secondary"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 text-xs font-bold text-ink">AI Analysis</td>
                  {selectedPins.map((pin) => (
                    <td key={pin.id} className="p-4 text-xs italic text-muted">
                      Pending Phase 7 Gemini analysis
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
