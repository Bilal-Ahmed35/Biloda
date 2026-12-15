import { useCallback, useEffect, useMemo, useState } from 'react';
import { Flame, Clock, TrendingUp, Compass } from 'lucide-react';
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

type ExploreTab = 'trending' | 'popular' | 'recent';

export function ExplorePage() {
  const { isConfigured } = useAuth();
  const { pins: demoPins } = useDemoState();
  const [activeTab, setActiveTab] = useState<ExploreTab>('trending');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [livePins, setLivePins] = useState<PinWithCreator[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadExplore = useCallback(async () => {
    if (!isConfigured) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await pinService.listPublicPins({
        category: selectedCategory,
        sort: activeTab,
        limit: 40,
      });
      setLivePins(data);
    } catch (err) {
      setError(normalizeError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, selectedCategory, activeTab]);

  useEffect(() => {
    void loadExplore();
  }, [loadExplore]);

  const demoFiltered = useMemo(() => {
    const base = demoPins.filter(
      (p) => !p.is_private && (selectedCategory === 'All' || p.category === selectedCategory),
    );
    if (activeTab === 'popular') {
      return [...base].sort((a, b) => b.likes_count - a.likes_count);
    }
    if (activeTab === 'recent') {
      return [...base].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
    }
    return [...base].sort(
      (a, b) =>
        b.likes_count + b.comments_count * 10 - (a.likes_count + a.comments_count * 10),
    );
  }, [demoPins, activeTab, selectedCategory]);

  const pinsToShow = isConfigured ? livePins : demoFiltered;

  return (
    <AppShell>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Explore Inspiration
          </h1>
          <p className="mt-1 text-sm text-muted">
            Browse curated ideas across design, architecture, fashion, DIY, and more.
          </p>
        </div>

        <div className="inline-flex rounded-pill border border-border bg-surface p-1">
          <TabPill
            active={activeTab === 'trending'}
            onClick={() => setActiveTab('trending')}
            icon={<Flame className="h-3.5 w-3.5" />}
            label="Trending"
          />
          <TabPill
            active={activeTab === 'popular'}
            onClick={() => setActiveTab('popular')}
            icon={<TrendingUp className="h-3.5 w-3.5" />}
            label="Popular"
          />
          <TabPill
            active={activeTab === 'recent'}
            onClick={() => setActiveTab('recent')}
            icon={<Clock className="h-3.5 w-3.5" />}
            label="Recent"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1">
        {['All', ...PIN_CATEGORIES].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`shrink-0 rounded-pill px-4 py-2 text-xs font-semibold transition-colors ${
              selectedCategory === cat
                ? 'bg-accent text-white'
                : 'border border-border bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {error ? (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={() => void loadExplore()} />
        </div>
      ) : null}

      {isLoading ? (
        <PinGridSkeleton count={10} />
      ) : pinsToShow.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-6 w-6" />}
          title="No Pins found in this category"
          description="Try selecting a different category or create a new Pin."
        />
      ) : (
        <MasonryGrid pins={pinsToShow} />
      )}
    </AppShell>
  );
}

function TabPill({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-pill px-3.5 py-1.5 text-xs font-semibold transition-colors ${
        active ? 'bg-ink text-white' : 'text-ink-secondary hover:text-ink'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
