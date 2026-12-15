import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Sparkles, GitCompare } from 'lucide-react';
import { ROUTES } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { pinService } from '@/services/pin.service';
import { boardService } from '@/services/board.service';
import type { PinWithCreator } from '@/types/pin';
import { AppShell } from '@/components/layout/AppShell';
import { MasonryGrid } from '@/components/pins/MasonryGrid';
import { PinGridSkeleton } from '@/components/ui/PinGridSkeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Button } from '@/components/ui/Button';

export function SavedPinsPage() {
  const { user, isConfigured } = useAuth();
  const { pins: demoPins, boards: demoBoards } = useDemoState();

  const [livePins, setLivePins] = useState<PinWithCreator[]>([]);
  const [boardCount, setBoardCount] = useState(0);
  const [isLoading, setIsLoading] = useState(isConfigured);
  const [error, setError] = useState<string | null>(null);

  const loadSaved = useCallback(async () => {
    if (!isConfigured || !user) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [savedPins, userBoards] = await Promise.all([
        pinService.listSavedPinsForUser(user.id),
        boardService.listUserBoards(user.id, true),
      ]);
      setLivePins(savedPins);
      setBoardCount(userBoards.length);
    } catch (err) {
      setError(normalizeError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, user]);

  useEffect(() => {
    void loadSaved();
  }, [loadSaved]);

  const demoSavedPins = useMemo(() => {
    const savedIds = new Set(demoBoards.flatMap((b) => b.pin_ids));
    return demoPins.filter((p) => savedIds.has(p.id));
  }, [demoPins, demoBoards]);

  const savedPins = isConfigured ? livePins : demoSavedPins;
  const totalBoards = isConfigured ? boardCount : demoBoards.length;

  return (
    <AppShell>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Saved Pins</h1>
          <p className="mt-1 text-sm text-muted">
            {savedPins.length} saved {savedPins.length === 1 ? 'Pin' : 'Pins'} across{' '}
            {totalBoards} {totalBoards === 1 ? 'Board' : 'Boards'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to={ROUTES.BOARDS}>
            <Button variant="secondary" size="sm">
              Manage Boards
            </Button>
          </Link>
          <Link to={ROUTES.AI_PLANNER}>
            <Button size="sm" leftIcon={<Sparkles className="h-3.5 w-3.5" />}>
              AI Action Plan
            </Button>
          </Link>
          <Link to={ROUTES.COMPARE}>
            <Button variant="dark" size="sm" leftIcon={<GitCompare className="h-3.5 w-3.5" />}>
              Compare Pins
            </Button>
          </Link>
        </div>
      </div>

      {error ? (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={() => void loadSaved()} />
        </div>
      ) : null}

      {isLoading ? (
        <PinGridSkeleton count={8} />
      ) : savedPins.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-6 w-6" />}
          title="No saved Pins yet"
          description="Browse the Home Feed or Explore page and click Save on any Pin."
          action={
            <Link to={ROUTES.HOME}>
              <Button>Discover Pins</Button>
            </Link>
          }
        />
      ) : (
        <MasonryGrid pins={savedPins} savedPinIds={savedPins.map((p) => p.id)} />
      )}
    </AppShell>
  );
}
