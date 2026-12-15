import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { PIN_CATEGORIES } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { pinService } from '@/services/pin.service';
import type { PinWithCreator } from '@/types/pin';
import { AppShell } from '@/components/layout/AppShell';
import { MasonryGrid } from '@/components/pins/MasonryGrid';
import { PinGridSkeleton } from '@/components/ui/PinGridSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Button } from '@/components/ui/Button';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const { isConfigured } = useAuth();
  const { pins: demoPins } = useDemoState();

  const [liveResults, setLiveResults] = useState<PinWithCreator[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = useCallback(async () => {
    if (!isConfigured) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await pinService.listPublicPins({
        search: initialQuery,
        category: categoryFilter,
        limit: 40,
      });
      setLiveResults(data);
    } catch (err) {
      setError(normalizeError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, initialQuery, categoryFilter]);

  useEffect(() => {
    void runSearch();
  }, [runSearch]);

  const demoResults = useMemo(() => {
    const q = initialQuery.trim().toLowerCase();
    return demoPins.filter((pin) => {
      if (pin.is_private) return false;
      if (categoryFilter !== 'All' && pin.category !== categoryFilter) return false;
      if (!q) return true;
      const inTitle = pin.title.toLowerCase().includes(q);
      const inDesc = (pin.description ?? '').toLowerCase().includes(q);
      const inCat = pin.category.toLowerCase().includes(q);
      const inTags = pin.tags.some((t) => t.toLowerCase().includes(q));
      return inTitle || inDesc || inCat || inTags;
    });
  }, [demoPins, initialQuery, categoryFilter]);

  const results = isConfigured ? liveResults : demoResults;

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-extrabold text-ink">
          {initialQuery ? `Results for "${initialQuery}"` : 'Search Pins'}
        </h1>
        <p className="mt-1 text-sm text-muted">
          Showing {results.length} {results.length === 1 ? 'Pin' : 'Pins'}
          {isConfigured ? '' : ' from demo catalog'}
        </p>

        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
          {['All', ...PIN_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`shrink-0 rounded-pill px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                categoryFilter === cat
                  ? 'bg-ink text-white'
                  : 'border border-border bg-surface text-ink-secondary hover:bg-surface-muted'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={() => void runSearch()} />
        </div>
      ) : null}

      {isLoading ? (
        <PinGridSkeleton count={8} />
      ) : results.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No matching Pins found"
          description="Try broadening your keywords or clearing the category filter."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setCategoryFilter('All');
                setSearchParams({});
              }}
            >
              Reset search
            </Button>
          }
        />
      ) : (
        <MasonryGrid pins={results} />
      )}
    </AppShell>
  );
}
