import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Globe, Edit3, Users } from 'lucide-react';
import { ROUTES } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { useToast } from '@/hooks/useToast';
import { profileService } from '@/services/profile.service';
import { pinService } from '@/services/pin.service';
import { boardService } from '@/services/board.service';
import { socialService } from '@/services/social.service';
import type { Profile } from '@/types/database';
import type { BoardWithPreview } from '@/types/board';
import type { PinWithCreator } from '@/types/pin';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { MasonryGrid } from '@/components/pins/MasonryGrid';
import { BoardCard } from '@/components/boards/BoardCard';

type FollowSummary = Pick<Profile, 'id' | 'username' | 'full_name' | 'avatar_url'>;

export function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, isConfigured } = useAuth();
  const {
    profiles: demoProfiles,
    currentUser: demoUser,
    pins: demoPins,
    boards: demoBoards,
    followingUserIds: demoFollowingIds,
    toggleFollow: toggleDemoFollow,
  } = useDemoState();

  const [liveProfile, setLiveProfile] = useState<Profile | null>(null);
  const [liveCreatedPins, setLiveCreatedPins] = useState<PinWithCreator[]>([]);
  const [liveBoards, setLiveBoards] = useState<BoardWithPreview[]>([]);
  const [followers, setFollowers] = useState<FollowSummary[]>([]);
  const [following, setFollowing] = useState<FollowSummary[]>([]);
  const [isFollowingLive, setIsFollowingLive] = useState(false);
  const [isLoading, setIsLoading] = useState(isConfigured);

  const [tab, setTab] = useState<'created' | 'saved'>('created');
  const [listModal, setListModal] = useState<'followers' | 'following' | null>(null);

  const loadProfile = useCallback(async () => {
    if (!isConfigured || !username) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const found = await profileService.getByUsername(username);
      setLiveProfile(found);
      if (found) {
        const viewingSelf = user?.id === found.id;
        const [created, boards, followData] = await Promise.all([
          pinService.listUserCreatedPins(found.id, viewingSelf),
          boardService.listUserBoards(found.id, viewingSelf),
          socialService.getFollowProfileData(found.id, user?.id),
        ]);
        setLiveCreatedPins(created);
        setLiveBoards(boards);
        setFollowers(followData.followers);
        setFollowing(followData.following);
        setIsFollowingLive(followData.isFollowing);
      }
    } catch (err) {
      showToast(normalizeError(err).message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [isConfigured, username, user?.id, showToast]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const demoProfile = demoProfiles.find((p) => p.username === username) ?? demoUser;
  const profile = isConfigured ? liveProfile : demoProfile;

  const isSelf = isConfigured
    ? Boolean(user && profile && user.id === profile.id)
    : profile?.id === demoUser.id;
  const isFollowing = isConfigured
    ? isFollowingLive
    : Boolean(profile && demoFollowingIds.includes(profile.id));

  const demoCreatedPins = useMemo(
    () =>
      demoPins.filter((p) => p.user_id === demoProfile.id && (!p.is_private || isSelf)),
    [demoPins, demoProfile.id, isSelf],
  );
  const demoVisibleBoards = useMemo(
    () =>
      demoBoards.filter((b) => b.user_id === demoProfile.id && (!b.is_private || isSelf)),
    [demoBoards, demoProfile.id, isSelf],
  );

  const createdPins = isConfigured ? liveCreatedPins : demoCreatedPins;
  const visibleBoards = isConfigured ? liveBoards : demoVisibleBoards;

  if (isLoading) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl space-y-4 py-8 text-center">
          <div className="mx-auto h-28 w-28 rounded-full skeleton-shimmer" />
          <div className="mx-auto h-6 w-48 rounded-full skeleton-shimmer" />
        </div>
      </AppShell>
    );
  }

  if (!profile) {
    return (
      <AppShell>
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Profile not found"
          description={`No BILODA user found with username @${username ?? ''}.`}
          action={<Button onClick={() => navigate(ROUTES.HOME)}>Back to Home</Button>}
        />
      </AppShell>
    );
  }

  const handleToggleFollow = async () => {
    if (!isConfigured) {
      toggleDemoFollow(profile.id);
      showToast(
        isFollowing
          ? `Unfollowed @${profile.username}`
          : `Following @${profile.username}`,
        'info',
      );
      return;
    }
    if (!user) {
      showToast('Please log in to follow users.', 'info');
      navigate(ROUTES.LOGIN);
      return;
    }
    const next = !isFollowingLive;
    setIsFollowingLive(next);
    try {
      if (next) {
        await socialService.followUser(user.id, profile.id);
        setFollowers((prev) => [
          ...prev,
          { id: user.id, username: user.email ?? 'you', full_name: null, avatar_url: null },
        ]);
      } else {
        await socialService.unfollowUser(user.id, profile.id);
        setFollowers((prev) => prev.filter((f) => f.id !== user.id));
      }
      showToast(
        next ? `Following @${profile.username}` : `Unfollowed @${profile.username}`,
        'info',
      );
    } catch (err) {
      setIsFollowingLive(!next);
      showToast(normalizeError(err).message, 'error');
    }
  };

  const modalUsers = isConfigured
    ? listModal === 'followers'
      ? followers
      : following
    : demoProfiles.filter((p) => p.id !== demoUser.id);

  return (
    <AppShell>
      {/* Pinterest-style centered profile header */}
      <div className="mx-auto max-w-2xl pb-8 pt-4 text-center">
        <UserAvatar
          src={profile.avatar_url}
          name={profile.full_name}
          username={profile.username}
          sizeClass="mx-auto h-28 w-28 text-3xl shadow-card"
        />
        <h1 className="mt-4 font-display text-3xl font-extrabold text-ink">
          {profile.full_name ?? profile.username}
        </h1>
        <p className="mt-1 text-sm text-muted">@{profile.username}</p>

        {profile.bio ? (
          <p className="mx-auto mt-3 max-w-lg text-sm text-ink-secondary">{profile.bio}</p>
        ) : null}

        {profile.website_url ? (
          <a
            href={profile.website_url}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-ink hover:underline"
          >
            <Globe className="h-3.5 w-3.5" />
            {profile.website_url.replace(/^https?:\/\//, '')}
          </a>
        ) : null}

        <div className="mt-4 flex items-center justify-center gap-4 text-sm font-semibold text-ink">
          <button
            type="button"
            onClick={() => setListModal('followers')}
            className="hover:underline"
          >
            {isConfigured ? followers.length : 2} followers
          </button>
          <span className="text-muted">·</span>
          <button
            type="button"
            onClick={() => setListModal('following')}
            className="hover:underline"
          >
            {isConfigured ? following.length : demoFollowingIds.length} following
          </button>
        </div>

        <div className="mt-5 flex items-center justify-center gap-2.5">
          {isSelf ? (
            <Link to={ROUTES.EDIT_PROFILE}>
              <Button variant="secondary" leftIcon={<Edit3 className="h-4 w-4" />}>
                Edit profile
              </Button>
            </Link>
          ) : (
            <Button
              variant={isFollowing ? 'dark' : 'primary'}
              onClick={() => void handleToggleFollow()}
            >
              {isFollowing ? 'Following' : 'Follow'}
            </Button>
          )}
        </div>

        {/* Created / Saved Tabs */}
        <div className="mt-8 flex items-center justify-center gap-6 border-b border-border">
          <button
            type="button"
            onClick={() => setTab('created')}
            className={`border-b-2 pb-3 text-sm font-bold transition-colors ${
              tab === 'created'
                ? 'border-ink text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            Created ({createdPins.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('saved')}
            className={`border-b-2 pb-3 text-sm font-bold transition-colors ${
              tab === 'saved'
                ? 'border-ink text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            Saved Boards ({visibleBoards.length})
          </button>
        </div>
      </div>

      {tab === 'created' ? (
        createdPins.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No created Pins yet"
            description="Pins published by this creator will appear here."
          />
        ) : (
          <MasonryGrid pins={createdPins} />
        )
      ) : visibleBoards.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No Boards yet"
          description="Public Boards organized by this user will appear here."
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleBoards.map((board) => (
            <BoardCard key={board.id} board={board} />
          ))}
        </div>
      )}

      <Modal
        isOpen={listModal !== null}
        onClose={() => setListModal(null)}
        title={listModal === 'followers' ? 'Followers' : 'Following'}
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-3">
          {modalUsers.length === 0 ? (
            <div className="flex items-center gap-2 text-xs text-muted">
              <Users className="h-4 w-4" /> No users to display yet.
            </div>
          ) : (
            modalUsers.map((u) => (
              <Link
                key={u.id}
                to={`/profile/${u.username}`}
                onClick={() => setListModal(null)}
                className="flex items-center gap-3 rounded-2xl p-2 hover:bg-surface-muted"
              >
                <UserAvatar
                  src={u.avatar_url}
                  name={u.full_name}
                  username={u.username}
                  sizeClass="h-10 w-10 text-xs"
                />
                <div>
                  <p className="text-sm font-bold text-ink">{u.full_name ?? u.username}</p>
                  <p className="text-xs text-muted">@{u.username}</p>
                </div>
              </Link>
            ))
          )}
        </div>
      </Modal>
    </AppShell>
  );
}
