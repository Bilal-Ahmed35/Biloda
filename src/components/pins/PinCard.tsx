import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ExternalLink, Check, Trash2 } from 'lucide-react';
import type { PinWithCreator } from '@/types/pin';
import { ROUTES } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { useToast } from '@/hooks/useToast';
import { socialService } from '@/services/social.service';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { SaveToBoardModal } from '@/components/pins/SaveToBoardModal';

interface PinCardProps {
  pin: PinWithCreator;
  isLiked?: boolean;
  isSaved?: boolean;
  onLikeChange?: (pinId: string, nextLiked: boolean) => void;
  onSavedChange?: () => void;
  onRemoveFromBoard?: () => void;
}

export function PinCard({
  pin,
  isLiked: controlledLiked,
  isSaved: controlledSaved,
  onLikeChange,
  onSavedChange,
  onRemoveFromBoard,
}: PinCardProps) {
  const navigate = useNavigate();
  const { user, isConfigured } = useAuth();
  const { likedPinIds, toggleLike, boards } = useDemoState();
  const { showToast } = useToast();
  const [saveOpen, setSaveOpen] = useState(false);
  const [localLiked, setLocalLiked] = useState(false);
  const [localSaved, setLocalSaved] = useState(false);

  const isLiked = isConfigured
    ? (controlledLiked ?? localLiked)
    : likedPinIds.includes(pin.id);

  const isSavedInAnyBoard = isConfigured
    ? (controlledSaved ?? localSaved)
    : boards.some((b) => b.pin_ids.includes(pin.id));

  const handleToggleLike = async () => {
    if (!isConfigured) {
      toggleLike(pin.id);
      showToast(isLiked ? 'Removed like' : 'Liked Pin', 'info');
      return;
    }

    if (!user) {
      showToast('Please log in to like Pins.', 'info');
      navigate(ROUTES.LOGIN);
      return;
    }

    const nextLiked = !isLiked;
    setLocalLiked(nextLiked);
    try {
      if (nextLiked) {
        await socialService.likePin(user.id, pin.id);
      } else {
        await socialService.unlikePin(user.id, pin.id);
      }
      onLikeChange?.(pin.id, nextLiked);
      showToast(nextLiked ? 'Liked Pin' : 'Removed like', 'info');
    } catch (err) {
      setLocalLiked(!nextLiked);
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleOpenSave = () => {
    if (isConfigured && !user) {
      showToast('Please log in to save Pins to Boards.', 'info');
      navigate(ROUTES.LOGIN);
      return;
    }
    setSaveOpen(true);
  };

  return (
    <>
      <article className="group mb-4 break-inside-avoid">
        <div className="relative overflow-hidden rounded-2xl bg-surface-muted shadow-card transition-shadow duration-200 group-hover:shadow-card-hover">
          <Link to={`/pin/${pin.id}`} className="block">
            <img
              src={pin.image_url}
              alt={pin.title}
              loading="lazy"
              className={`w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
                pin.aspect_class ?? 'aspect-[3/4]'
              }`}
            />
          </Link>

          {/* Pinterest-style hover overlay */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-ink/40 via-transparent to-ink/50 p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <div className="flex items-start justify-between gap-2">
              <span className="pointer-events-auto rounded-pill bg-surface/90 px-2.5 py-1 text-[11px] font-semibold text-ink backdrop-blur-sm">
                {pin.category}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleOpenSave();
                }}
                className={`pointer-events-auto inline-flex items-center gap-1 rounded-pill px-4 py-2 text-xs font-bold shadow-sm transition-colors ${
                  isSavedInAnyBoard
                    ? 'bg-ink text-white hover:bg-ink/90'
                    : 'bg-accent text-white hover:bg-accent-hover'
                }`}
              >
                {isSavedInAnyBoard ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Saved
                  </>
                ) : (
                  'Save'
                )}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              {pin.destination_url ? (
                <a
                  href={pin.destination_url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="pointer-events-auto inline-flex max-w-[140px] items-center gap-1 truncate rounded-pill bg-surface/90 px-2.5 py-1 text-[11px] font-semibold text-ink backdrop-blur-sm hover:bg-surface"
                >
                  <ExternalLink className="h-3 w-3 shrink-0" />
                  <span className="truncate">Source</span>
                </a>
              ) : (
                <span />
              )}

              <div className="pointer-events-auto flex items-center gap-1.5">
                {onRemoveFromBoard ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onRemoveFromBoard();
                    }}
                    aria-label="Remove pin from board"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-surface/90 text-ink shadow-sm backdrop-blur-sm hover:bg-surface hover:text-accent"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    void handleToggleLike();
                  }}
                  aria-label={isLiked ? 'Unlike pin' : 'Like pin'}
                  className={`flex h-8 w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition-colors ${
                    isLiked
                      ? 'bg-accent text-white'
                      : 'bg-surface/90 text-ink hover:bg-surface'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Pin caption & creator */}
        <div className="mt-2 px-1">
          <Link
            to={`/pin/${pin.id}`}
            className="line-clamp-2 text-[13px] font-semibold leading-snug text-ink hover:underline"
          >
            {pin.title}
          </Link>
          <Link
            to={`/profile/${pin.creator.username}`}
            className="mt-1.5 flex items-center gap-1.5 text-xs text-muted hover:text-ink"
          >
            <UserAvatar
              src={pin.creator.avatar_url}
              name={pin.creator.full_name}
              username={pin.creator.username}
              sizeClass="h-5 w-5 text-[10px]"
            />
            <span className="truncate">{pin.creator.full_name ?? pin.creator.username}</span>
          </Link>
        </div>
      </article>

      <SaveToBoardModal
        pin={pin}
        isOpen={saveOpen}
        onClose={() => setSaveOpen(false)}
        onSaved={() => {
          setLocalSaved(true);
          onSavedChange?.();
        }}
      />
    </>
  );
}
