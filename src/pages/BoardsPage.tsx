import { useCallback, useEffect, useState } from 'react';
import { Plus, Layers } from 'lucide-react';
import { normalizeError } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { useToast } from '@/hooks/useToast';
import { boardService } from '@/services/board.service';
import type { BoardWithPreview } from '@/types/board';
import { AppShell } from '@/components/layout/AppShell';
import { BoardCard } from '@/components/boards/BoardCard';
import { BoardFormModal } from '@/components/boards/BoardFormModal';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';

export function BoardsPage() {
  const { user, isConfigured } = useAuth();
  const { boards: demoBoards, createBoard: createDemoBoard } = useDemoState();
  const { showToast } = useToast();

  const [liveBoards, setLiveBoards] = useState<BoardWithPreview[]>([]);
  const [isLoading, setIsLoading] = useState(isConfigured);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const loadBoards = useCallback(async () => {
    if (!isConfigured || !user) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await boardService.listUserBoards(user.id, true);
      setLiveBoards(data);
    } catch (err) {
      setError(normalizeError(err).message);
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, user]);

  useEffect(() => {
    void loadBoards();
  }, [loadBoards]);

  const boards = isConfigured ? liveBoards : demoBoards;

  const handleCreate = async (values: {
    title: string;
    description: string;
    is_private: boolean;
  }) => {
    if (!isConfigured) {
      createDemoBoard(values);
      showToast(`Created board "${values.title}"`, 'success');
      return;
    }
    if (!user) return;
    try {
      const created = await boardService.createBoard(user.id, values);
      setLiveBoards((prev) => [created, ...prev]);
      showToast(`Created board "${created.title}"`, 'success');
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  return (
    <AppShell>
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Your Boards</h1>
          <p className="mt-1 text-sm text-muted">
            Organize inspiration into public or private project collections.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
          Create Board
        </Button>
      </div>

      {error ? (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={() => void loadBoards()} />
        </div>
      ) : null}

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-56 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      ) : boards.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-6 w-6" />}
          title="No Boards created yet"
          description="Create your first Board to group Pins for your next room, outfit, or DIY project."
          action={<Button onClick={() => setModalOpen(true)}>Create Board</Button>}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {boards.map((board) => (
            <BoardCard key={board.id} board={board} />
          ))}
        </div>
      )}

      <BoardFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={(values) => {
          void handleCreate(values);
        }}
      />
    </AppShell>
  );
}
