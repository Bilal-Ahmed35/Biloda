import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Lock, Edit3, Trash2, Sparkles, GitCompare, ArrowLeft } from 'lucide-react';
import { ROUTES } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { useToast } from '@/hooks/useToast';
import { boardService } from '@/services/board.service';
import type { BoardWithPreview } from '@/types/board';
import type { PinWithCreator } from '@/types/pin';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { MasonryGrid } from '@/components/pins/MasonryGrid';
import { BoardFormModal } from '@/components/boards/BoardFormModal';

export function BoardDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, isConfigured } = useAuth();
  const {
    boards: demoBoards,
    pins: demoPins,
    updateBoard: updateDemoBoard,
    deleteBoard: deleteDemoBoard,
    removePinFromBoard: removeDemoPinFromBoard,
  } = useDemoState();

  const [liveBoard, setLiveBoard] = useState<BoardWithPreview | null>(null);
  const [liveBoardPins, setLiveBoardPins] = useState<PinWithCreator[]>([]);
  const [isLoading, setIsLoading] = useState(isConfigured);
  const [editOpen, setEditOpen] = useState(false);

  const loadBoard = useCallback(async () => {
    if (!isConfigured || !id) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const result = await boardService.getBoardWithPins(id);
      setLiveBoard(result?.board ?? null);
      setLiveBoardPins(result?.pins ?? []);
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, id, showToast]);

  useEffect(() => {
    void loadBoard();
  }, [loadBoard]);

  const board = isConfigured ? liveBoard : demoBoards.find((b) => b.id === id) ?? null;

  if (isLoading) {
    return (
      <AppShell>
        <div className="h-36 rounded-3xl skeleton-shimmer" />
      </AppShell>
    );
  }

  if (!board) {
    return (
      <AppShell>
        <EmptyState
          icon={<Lock className="h-6 w-6" />}
          title="Board not found"
          description="This board does not exist, was deleted, or is private."
          action={<Button onClick={() => navigate(ROUTES.BOARDS)}>Back to Boards</Button>}
        />
      </AppShell>
    );
  }

  const isOwner = !isConfigured || user?.id === board.user_id;
  const boardPins = isConfigured
    ? liveBoardPins
    : demoPins.filter((p) => board.pin_ids.includes(p.id));

  const handleUpdate = async (values: {
    title: string;
    description: string;
    is_private: boolean;
  }) => {
    if (!isConfigured) {
      updateDemoBoard(board.id, values);
      showToast('Board updated', 'success');
      return;
    }
    if (!user) return;
    try {
      const updated = await boardService.updateBoard(board.id, user.id, values);
      setLiveBoard((prev) =>
        prev
          ? {
              ...prev,
              title: updated.title,
              description: updated.description,
              is_private: updated.is_private,
            }
          : prev,
      );
      showToast('Board updated', 'success');
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!isConfigured) {
      deleteDemoBoard(board.id);
      showToast('Board deleted', 'info');
      navigate(ROUTES.BOARDS);
      return;
    }
    if (!user) return;
    try {
      await boardService.deleteBoard(board.id, user.id);
      showToast('Board deleted', 'info');
      navigate(ROUTES.BOARDS);
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleRemovePin = async (pinId: string) => {
    if (!isConfigured) {
      removeDemoPinFromBoard(pinId, board.id);
      showToast('Removed Pin from board', 'info');
      return;
    }
    try {
      await boardService.removePinFromBoard(board.id, pinId);
      setLiveBoardPins((prev) => prev.filter((p) => p.id !== pinId));
      showToast('Removed Pin from board', 'info');
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  return (
    <AppShell>
      <button
        type="button"
        onClick={() => navigate(ROUTES.BOARDS)}
        className="mb-4 inline-flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-sm font-semibold text-ink-secondary hover:bg-surface-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        All Boards
      </button>

      <div className="mb-8 flex flex-col items-start justify-between gap-4 rounded-3xl border border-border bg-surface p-6 shadow-card sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
              {board.title}
            </h1>
            {board.is_private ? (
              <Badge variant="neutral">
                <Lock className="h-3 w-3" /> Private
              </Badge>
            ) : null}
          </div>
          {board.description ? (
            <p className="mt-1.5 max-w-2xl text-sm text-ink-secondary">{board.description}</p>
          ) : null}
          <p className="mt-2 text-xs font-medium text-muted">
            {boardPins.length} {boardPins.length === 1 ? 'Pin' : 'Pins'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to={`${ROUTES.AI_PLANNER}?board=${board.id}`}>
            <Button size="sm" leftIcon={<Sparkles className="h-3.5 w-3.5" />}>
              Generate AI Plan
            </Button>
          </Link>
          <Link to={`${ROUTES.COMPARE}?board=${board.id}`}>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<GitCompare className="h-3.5 w-3.5" />}
            >
              Compare Pins
            </Button>
          </Link>
          {isOwner ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                onClick={() => setEditOpen(true)}
              >
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<Trash2 className="h-3.5 w-3.5 text-accent" />}
                onClick={() => void handleDelete()}
              >
                Delete
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {boardPins.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6" />}
          title="This board has no Pins yet"
          description="Save Pins from the Home Feed or Explore page into this board."
          action={
            <Link to={ROUTES.HOME}>
              <Button>Browse Pins</Button>
            </Link>
          }
        />
      ) : (
        <MasonryGrid
          pins={boardPins}
          onRemovePin={isOwner ? (pinId) => void handleRemovePin(pinId) : undefined}
        />
      )}

      <BoardFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        mode="edit"
        initialValues={{
          title: board.title,
          description: board.description ?? '',
          is_private: board.is_private,
        }}
        onSubmit={(values) => {
          void handleUpdate(values);
        }}
      />
    </AppShell>
  );
}
