import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, Plus } from 'lucide-react';
import { PIN_CATEGORIES, ROUTES } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { pinService } from '@/services/pin.service';
import { socialService } from '@/services/social.service';
import { boardService } from '@/services/board.service';
import type { PinWithCreator } from '@/types/pin';
import { AppShell } from '@/components/layout/AppShell';
import { MasonryGrid } from '@/components/pins/MasonryGrid';
import { PinGridSkeleton } from '@/components/ui/PinGridSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

const PAGE_SIZE = 20;

export function HomeFeedPage() {
  const { user, isConfigured } = useAuth();
  const { pins: demoPins } = useDemoState();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [livePins, setLivePins] = useState<PinWithCreator[]>([]);
  const [likedPinIds, setLikedPinIds] = useState<string[]>([]);
  const [savedPinIds, setSavedPinIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = useCallback(
    async (offset = 0, append = false) => {
      if (!isConfigured) return;
      if (append) setIsLoadingMore(true);
      else setIsLoading(true);
      setError(null);

      try {
        const fetched = await pinService.listPublicPins({
          category: selectedCategory,
          limit: PAGE_SIZE,
          offset,
        });
        setLivePins((prev) => (append ? [...prev, ...fetched] : fetched));
        setHasMore(fetched.length === PAGE_SIZE);
      } catch (err) {
        setError(normalizeError(err).message);
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [isConfigured, selectedCategory],
  );

  useEffect(() => {
    void loadFeed(0, false);
  }, [loadFeed]);

  useEffect(() => {
    if (!isConfigured || !user) return;
    socialService.getLikedPinIds(user.id).then(setLikedPinIds).catch(() => {});
    boardService
      .listUserBoards(user.id, true)
      .then((boards) => {
        setSavedPinIds(Array.from(new Set(boards.flatMap((b) => b.pin_ids))));
      })
      .catch(() => {});
  }, [isConfigured, user]);

  const demoFiltered = useMemo(() => {
    const publicPins = demoPins.filter((pin) => !pin.is_private);
    if (selectedCategory === 'All') return publicPins;
    return publicPins.filter((pin) => pin.category === selectedCategory);
  }, [demoPins, selectedCategory]);

  const visiblePins = isConfigured ? livePins : demoFiltered;

  return (
    <AppShell>
      {/* Category quick-filter strip */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {['All', ...PIN_CATEGORIES].map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`shrink-0 rounded-pill px-4 py-2 text-xs font-semibold transition-colors ${
                selectedCategory === category
                  ? 'bg-ink text-white'
                  : 'border border-border bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
        {!isConfigured ? <Badge variant="neutral">Demo Feed Preview</Badge> : null}
      </div>

      {error ? (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={() => void loadFeed(0, false)} />
        </div>
      ) : null}

      {isLoading ? (
        <PinGridSkeleton count={10} />
      ) : visiblePins.length === 0 ? (
        <EmptyState
          icon={<Compass className="h-6 w-6" />}
          title={
            selectedCategory === 'All'
              ? 'No public Pins yet'
              : `No Pins in ${selectedCategory} yet`
          }
          description="Create your first Pin to start populating the BILODA discovery feed."
          action={
            <Link to={ROUTES.PIN_NEW}>
              <Button leftIcon={<Plus className="h-4 w-4" />}>Create Pin</Button>
            </Link>
          }
        />
      ) : (
        <>
          <MasonryGrid
            pins={visiblePins}
            likedPinIds={isConfigured ? likedPinIds : undefined}
            savedPinIds={isConfigured ? savedPinIds : undefined}
            onLikeChange={(pinId, nextLiked) => {
              setLikedPinIds((prev) =>
                nextLiked ? [...prev, pinId] : prev.filter((id) => id !== pinId),
              );
            }}
          />
          {isConfigured && hasMore ? (
            <div className="mt-8 flex justify-center">
              <Button
                variant="secondary"
                isLoading={isLoadingMore}
                onClick={() => void loadFeed(livePins.length, true)}
              >
                Load more Pins
              </Button>
            </div>
          ) : null}
        </>
      )}
    </AppShell>
  );
}
