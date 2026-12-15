import { useEffect, useState, type FormEvent } from 'react';
import { Check, Lock, Plus } from 'lucide-react';
import type { BoardWithPreview } from '@/types/board';
import type { PinWithCreator } from '@/types/pin';
import { normalizeError } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { useToast } from '@/hooks/useToast';
import { boardService } from '@/services/board.service';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

interface SaveToBoardModalProps {
  pin: PinWithCreator;
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export function SaveToBoardModal({ pin, isOpen, onClose, onSaved }: SaveToBoardModalProps) {
  const { user, isConfigured } = useAuth();
  const { boards: demoBoards, savePinToBoard, createBoard } = useDemoState();
  const { showToast } = useToast();

  const [liveBoards, setLiveBoards] = useState<BoardWithPreview[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [newBoardTitle, setNewBoardTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (!isOpen || !isConfigured || !user) return;
    let active = true;
    setIsLoading(true);
    boardService
      .listUserBoards(user.id, true)
      .then((data) => {
        if (active) setLiveBoards(data);
      })
      .catch((err) => {
        if (active) showToast(normalizeError(err).message, 'error');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, isConfigured, user, showToast]);

  const boards = isConfigured ? liveBoards : demoBoards;

  const handleSave = async (boardId: string, boardTitle: string) => {
    if (!isConfigured) {
      const added = savePinToBoard(pin.id, boardId);
      showToast(
        added ? `Saved to "${boardTitle}"` : `Already in "${boardTitle}"`,
        added ? 'success' : 'info',
      );
      onSaved?.();
      onClose();
      return;
    }

    if (!user) return;
    try {
      const added = await boardService.addPinToBoard(boardId, pin.id, user.id);
      showToast(
        added ? `Saved to "${boardTitle}"` : `Already in "${boardTitle}"`,
        added ? 'success' : 'info',
      );
      onSaved?.();
      onClose();
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleCreateAndSave = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = newBoardTitle.trim();
    if (!trimmed) return;

    if (!isConfigured) {
      const created = createBoard({ title: trimmed, description: '', is_private: false });
      savePinToBoard(pin.id, created.id);
      setNewBoardTitle('');
      setIsCreating(false);
      showToast(`Created "${created.title}" and saved Pin`, 'success');
      onSaved?.();
      onClose();
      return;
    }

    if (!user) return;
    try {
      const created = await boardService.createBoard(user.id, {
        title: trimmed,
        description: '',
        is_private: false,
      });
      await boardService.addPinToBoard(created.id, pin.id, user.id);
      setNewBoardTitle('');
      setIsCreating(false);
      showToast(`Created "${created.title}" and saved Pin`, 'success');
      onSaved?.();
      onClose();
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Save to Board"
      subtitle={pin.title}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-3">
        <div className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
          {isLoading ? (
            <p className="py-6 text-center text-xs text-muted">Loading your boards...</p>
          ) : boards.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted">
              No boards yet. Create one below to save this Pin.
            </p>
          ) : (
            boards.map((board) => {
              const alreadySaved = board.pin_ids.includes(pin.id);
              return (
                <button
                  key={board.id}
                  type="button"
                  onClick={() => void handleSave(board.id, board.title)}
                  className="flex w-full items-center justify-between rounded-2xl border border-border bg-canvas px-3 py-2.5 text-left transition-colors hover:border-ink/30 hover:bg-surface-muted"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-surface-muted">
                      {board.preview_images[0] ? (
                        <img
                          src={board.preview_images[0]}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-semibold text-ink">
                          {board.title}
                        </span>
                        {board.is_private ? (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-muted" />
                        ) : null}
                      </div>
                      <p className="text-xs text-muted">{board.pin_count} Pins</p>
                    </div>
                  </div>
                  <span
                    className={`rounded-pill px-3 py-1 text-xs font-semibold ${
                      alreadySaved ? 'bg-ink text-white' : 'bg-accent text-white'
                    }`}
                  >
                    {alreadySaved ? (
                      <span className="inline-flex items-center gap-1">
                        <Check className="h-3 w-3" /> Saved
                      </span>
                    ) : (
                      'Save'
                    )}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {isCreating ? (
          <form onSubmit={handleCreateAndSave} className="space-y-3 border-t border-border pt-3">
            <Input
              label="New board name"
              placeholder="e.g. Living Room Lighting"
              value={newBoardTitle}
              onChange={(e) => setNewBoardTitle(e.target.value)}
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsCreating(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={!newBoardTitle.trim()}>
                Create & Save
              </Button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setIsCreating(true)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border py-3 text-sm font-semibold text-ink-secondary transition-colors hover:border-ink hover:text-ink"
          >
            <Plus className="h-4 w-4" />
            Create new board
          </button>
        )}
      </div>
    </Modal>
  );
}
