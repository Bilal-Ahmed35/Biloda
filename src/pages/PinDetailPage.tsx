import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Heart,
  ExternalLink,
  Edit3,
  Trash2,
  GitCompare,
  Sparkles,
  Lock,
} from 'lucide-react';
import { ROUTES } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { useToast } from '@/hooks/useToast';
import { pinService } from '@/services/pin.service';
import { socialService } from '@/services/social.service';
import type { PinWithCreator } from '@/types/pin';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { SaveToBoardModal } from '@/components/pins/SaveToBoardModal';
import { MasonryGrid } from '@/components/pins/MasonryGrid';
import { CommentSection } from '@/components/social/CommentSection';

export function PinDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, isConfigured } = useAuth();
  const {
    pins: demoPins,
    currentUser: demoUser,
    likedPinIds: demoLikedIds,
    followingUserIds: demoFollowingIds,
    toggleLike: toggleDemoLike,
    toggleFollow: toggleDemoFollow,
    deletePin: deleteDemoPin,
  } = useDemoState();

  const [livePin, setLivePin] = useState<PinWithCreator | null>(null);
  const [relatedLivePins, setRelatedLivePins] = useState<PinWithCreator[]>([]);
  const [isLoading, setIsLoading] = useState(isConfigured);
  const [liveLiked, setLiveLiked] = useState(false);
  const [liveFollowing, setLiveFollowing] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);

  useEffect(() => {
    if (!isConfigured || !id) return;
    let active = true;
    setIsLoading(true);

    pinService
      .getById(id)
      .then(async (found) => {
        if (!active) return;
        setLivePin(found);
        if (found) {
          const [related, likedIds, followData] = await Promise.all([
            pinService.listPublicPins({ category: found.category, limit: 7 }),
            user ? socialService.getLikedPinIds(user.id) : Promise.resolve([]),
            socialService.getFollowProfileData(found.creator.id, user?.id),
          ]);
          if (!active) return;
          setRelatedLivePins(related.filter((p) => p.id !== found.id).slice(0, 6));
          setLiveLiked(likedIds.includes(found.id));
          setLiveFollowing(followData.isFollowing);
        }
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
  }, [id, isConfigured, user, showToast]);

  const pin = isConfigured ? livePin : demoPins.find((p) => p.id === id) ?? null;

  if (isLoading) {
    return (
      <AppShell>
        <div className="mx-auto max-w-5xl">
          <div className="h-[520px] w-full rounded-3xl skeleton-shimmer" />
        </div>
      </AppShell>
    );
  }

  if (!pin) {
    return (
      <AppShell>
        <EmptyState
          icon={<Sparkles className="h-6 w-6" />}
          title="Pin not found"
          description="This Pin may have been removed or is private."
          action={<Button onClick={() => navigate(ROUTES.HOME)}>Back to Home Feed</Button>}
        />
      </AppShell>
    );
  }

  const isLiked = isConfigured ? liveLiked : demoLikedIds.includes(pin.id);
  const isOwner = isConfigured ? user?.id === pin.user_id : pin.user_id === demoUser.id;
  const isFollowing = isConfigured
    ? liveFollowing
    : demoFollowingIds.includes(pin.creator.id);
  const relatedPins = isConfigured
    ? relatedLivePins
    : demoPins.filter((p) => p.id !== pin.id && !p.is_private).slice(0, 6);

  const handleToggleLike = async () => {
    if (!isConfigured) {
      toggleDemoLike(pin.id);
      return;
    }
    if (!user) {
      showToast('Please log in to like Pins.', 'info');
      navigate(ROUTES.LOGIN);
      return;
    }
    const next = !liveLiked;
    setLiveLiked(next);
    setLivePin((prev) =>
      prev ? { ...prev, likes_count: Math.max(0, prev.likes_count + (next ? 1 : -1)) } : prev,
    );
    try {
      if (next) await socialService.likePin(user.id, pin.id);
      else await socialService.unlikePin(user.id, pin.id);
    } catch (err) {
      setLiveLiked(!next);
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleToggleFollow = async () => {
    if (!isConfigured) {
      toggleDemoFollow(pin.creator.id);
      showToast(
        isFollowing
          ? `Unfollowed @${pin.creator.username}`
          : `Following @${pin.creator.username}`,
        'info',
      );
      return;
    }
    if (!user) {
      showToast('Please log in to follow creators.', 'info');
      navigate(ROUTES.LOGIN);
      return;
    }
    const next = !liveFollowing;
    setLiveFollowing(next);
    try {
      if (next) await socialService.followUser(user.id, pin.creator.id);
      else await socialService.unfollowUser(user.id, pin.creator.id);
      showToast(
        next ? `Following @${pin.creator.username}` : `Unfollowed @${pin.creator.username}`,
        'info',
      );
    } catch (err) {
      setLiveFollowing(!next);
      showToast(normalizeError(err).message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!isConfigured) {
      deleteDemoPin(pin.id);
      showToast('Pin deleted', 'info');
      navigate(ROUTES.HOME);
      return;
    }
    if (!user) return;
    try {
      await pinService.deletePin(pin.id, user.id, pin.image_path, pin.is_private);
      showToast('Pin deleted', 'info');
      navigate(ROUTES.HOME);
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-4 inline-flex items-center gap-1.5 rounded-pill px-3 py-1.5 text-sm font-semibold text-ink-secondary hover:bg-surface-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        {/* Pinterest-style centered split card */}
        <div className="grid overflow-hidden rounded-3xl border border-border bg-surface shadow-modal lg:grid-cols-12">
          <div className="bg-surface-muted lg:col-span-6">
            <img
              src={pin.image_url}
              alt={pin.title}
              className="h-full max-h-[680px] w-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
            <div className="space-y-5">
              {/* Top Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleLike()}
                    aria-label={isLiked ? 'Unlike pin' : 'Like pin'}
                    className={`inline-flex items-center gap-1.5 rounded-pill border px-3.5 py-2 text-xs font-bold transition-colors ${
                      isLiked
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-border bg-surface text-ink hover:bg-surface-muted'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                    <span>{pin.likes_count}</span>
                  </button>

                  <Link
                    to={`${ROUTES.COMPARE}?pins=${pin.id}`}
                    className="inline-flex items-center gap-1.5 rounded-pill border border-border px-3.5 py-2 text-xs font-semibold text-ink hover:bg-surface-muted"
                  >
                    <GitCompare className="h-3.5 w-3.5" />
                    Compare
                  </Link>

                  {isOwner ? (
                    <>
                      <Link
                        to={`/pin/${pin.id}/edit`}
                        className="inline-flex items-center gap-1 rounded-pill border border-border px-3 py-2 text-xs font-semibold text-ink hover:bg-surface-muted"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDelete()}
                        aria-label="Delete Pin"
                        className="inline-flex items-center rounded-pill border border-border p-2 text-muted hover:border-accent hover:text-accent"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  ) : null}
                </div>

                <Button
                  onClick={() => {
                    if (isConfigured && !user) {
                      showToast('Please log in to save Pins.', 'info');
                      navigate(ROUTES.LOGIN);
                      return;
                    }
                    setSaveOpen(true);
                  }}
                >
                  Save
                </Button>
              </div>

              {/* Metadata */}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="neutral">{pin.category}</Badge>
                  {pin.is_private ? (
                    <Badge variant="neutral">
                      <Lock className="h-3 w-3" /> Private
                    </Badge>
                  ) : null}
                  {pin.is_demo ? <Badge variant="amber">Demo Pin</Badge> : null}
                </div>
                <h1 className="mt-3 font-display text-2xl font-extrabold text-ink">
                  {pin.title}
                </h1>
                {pin.description ? (
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {pin.description}
                  </p>
                ) : null}

                {pin.destination_url ? (
                  <a
                    href={pin.destination_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Visit source link
                  </a>
                ) : null}

                {pin.tags.length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {pin.tags.map((tag) => (
                      <Link
                        key={tag}
                        to={`${ROUTES.SEARCH}?q=${encodeURIComponent(tag)}`}
                        className="rounded-pill bg-surface-muted px-3 py-1 text-xs font-medium text-ink-secondary hover:bg-border/70 hover:text-ink"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Creator Row */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-canvas p-3.5">
                <Link
                  to={`/profile/${pin.creator.username}`}
                  className="flex items-center gap-3 overflow-hidden"
                >
                  <UserAvatar
                    src={pin.creator.avatar_url}
                    name={pin.creator.full_name}
                    username={pin.creator.username}
                    sizeClass="h-10 w-10 text-sm"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">
                      {pin.creator.full_name ?? pin.creator.username}
                    </p>
                    <p className="truncate text-xs text-muted">@{pin.creator.username}</p>
                  </div>
                </Link>
                {!isOwner ? (
                  <Button
                    variant={isFollowing ? 'dark' : 'secondary'}
                    size="sm"
                    onClick={() => void handleToggleFollow()}
                  >
                    {isFollowing ? 'Following' : 'Follow'}
                  </Button>
                ) : null}
              </div>

              <CommentSection pinId={pin.id} />
            </div>
          </div>
        </div>

        {/* Related Pins */}
        {relatedPins.length > 0 ? (
          <section className="mt-12">
            <h2 className="mb-4 font-display text-lg font-bold text-ink">More like this</h2>
            <MasonryGrid pins={relatedPins} />
          </section>
        ) : null}
      </div>

      <SaveToBoardModal pin={pin} isOpen={saveOpen} onClose={() => setSaveOpen(false)} />
    </AppShell>
  );
}
