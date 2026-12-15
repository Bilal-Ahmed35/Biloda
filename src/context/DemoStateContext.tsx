import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  CURRENT_DEMO_USER,
  DEMO_BOARDS,
  DEMO_COMMENTS,
  DEMO_PINS,
  DEMO_PROFILES,
} from '@/data/demoData';
import type { BoardWithPreview } from '@/types/board';
import type { Profile } from '@/types/database';
import type { PinComment, PinWithCreator } from '@/types/pin';

interface CreatePinInput {
  title: string;
  description: string;
  image_url: string;
  category: string;
  tags: string[];
  destination_url: string | null;
  is_private: boolean;
  boardId?: string;
}

interface CreateBoardInput {
  title: string;
  description: string;
  is_private: boolean;
}

interface DemoStateContextValue {
  currentUser: Profile;
  profiles: Profile[];
  pins: PinWithCreator[];
  boards: BoardWithPreview[];
  comments: PinComment[];
  likedPinIds: string[];
  followingUserIds: string[];
  toggleLike: (pinId: string) => void;
  toggleFollow: (userId: string) => void;
  savePinToBoard: (pinId: string, boardId: string) => boolean;
  removePinFromBoard: (pinId: string, boardId: string) => void;
  createBoard: (input: CreateBoardInput) => BoardWithPreview;
  updateBoard: (boardId: string, input: Partial<CreateBoardInput>) => void;
  deleteBoard: (boardId: string) => void;
  createPin: (input: CreatePinInput) => PinWithCreator;
  updatePin: (pinId: string, input: Partial<CreatePinInput>) => void;
  deletePin: (pinId: string) => void;
  addComment: (pinId: string, content: string) => void;
  deleteComment: (commentId: string) => void;
  updateProfile: (updates: Partial<Pick<Profile, 'full_name' | 'username' | 'bio' | 'website_url' | 'avatar_url'>>) => void;
}

const DemoStateContext = createContext<DemoStateContextValue | null>(null);

/**
 * Phase 3 UI-only state provider backed by realistic demo data.
 * Replaced by live Supabase services & AuthContext in Phases 4 & 5.
 */
export function DemoStateProvider({ children }: { children: ReactNode }) {
  const [profiles, setProfiles] = useState<Profile[]>(DEMO_PROFILES);
  const [pins, setPins] = useState<PinWithCreator[]>(DEMO_PINS);
  const [boards, setBoards] = useState<BoardWithPreview[]>(DEMO_BOARDS);
  const [comments, setComments] = useState<PinComment[]>(DEMO_COMMENTS);
  const [likedPinIds, setLikedPinIds] = useState<string[]>(['demo-pin-1', 'demo-pin-5']);
  const [followingUserIds, setFollowingUserIds] = useState<string[]>(['demo-user-2']);

  const currentUser = useMemo(
    () => profiles.find((p) => p.id === CURRENT_DEMO_USER.id) ?? CURRENT_DEMO_USER,
    [profiles],
  );

  const toggleLike = useCallback((pinId: string) => {
    setLikedPinIds((prev) => {
      const exists = prev.includes(pinId);
      setPins((currentPins) =>
        currentPins.map((pin) =>
          pin.id === pinId
            ? { ...pin, likes_count: Math.max(0, pin.likes_count + (exists ? -1 : 1)) }
            : pin,
        ),
      );
      return exists ? prev.filter((id) => id !== pinId) : [...prev, pinId];
    });
  }, []);

  const toggleFollow = useCallback((userId: string) => {
    if (userId === CURRENT_DEMO_USER.id) return;
    setFollowingUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  }, []);

  const savePinToBoard = useCallback(
    (pinId: string, boardId: string) => {
      const pin = pins.find((p) => p.id === pinId);
      if (!pin) return false;
      let added = false;
      setBoards((prev) =>
        prev.map((board) => {
          if (board.id !== boardId) return board;
          if (board.pin_ids.includes(pinId)) return board;
          added = true;
          const nextPinIds = [pinId, ...board.pin_ids];
          return {
            ...board,
            pin_ids: nextPinIds,
            pin_count: nextPinIds.length,
            preview_images: [pin.image_url, ...board.preview_images].slice(0, 3),
            cover_image_url: board.cover_image_url ?? pin.image_url,
            updated_at: new Date().toISOString(),
          };
        }),
      );
      return added;
    },
    [pins],
  );

  const removePinFromBoard = useCallback((pinId: string, boardId: string) => {
    setBoards((prev) =>
      prev.map((board) => {
        if (board.id !== boardId) return board;
        const nextPinIds = board.pin_ids.filter((id) => id !== pinId);
        return {
          ...board,
          pin_ids: nextPinIds,
          pin_count: nextPinIds.length,
          updated_at: new Date().toISOString(),
        };
      }),
    );
  }, []);

  const createBoard = useCallback(
    (input: CreateBoardInput) => {
      const now = new Date().toISOString();
      const newBoard: BoardWithPreview = {
        id: `local-board-${Date.now()}`,
        user_id: currentUser.id,
        title: input.title,
        description: input.description || null,
        cover_image_url: null,
        is_private: input.is_private,
        created_at: now,
        updated_at: now,
        pin_count: 0,
        preview_images: [],
        pin_ids: [],
      };
      setBoards((prev) => [newBoard, ...prev]);
      return newBoard;
    },
    [currentUser.id],
  );

  const updateBoard = useCallback((boardId: string, input: Partial<CreateBoardInput>) => {
    setBoards((prev) =>
      prev.map((board) =>
        board.id === boardId
          ? {
              ...board,
              title: input.title ?? board.title,
              description:
                input.description !== undefined ? input.description : board.description,
              is_private: input.is_private ?? board.is_private,
              updated_at: new Date().toISOString(),
            }
          : board,
      ),
    );
  }, []);

  const deleteBoard = useCallback((boardId: string) => {
    setBoards((prev) => prev.filter((b) => b.id !== boardId));
  }, []);

  const createPin = useCallback(
    (input: CreatePinInput) => {
      const now = new Date().toISOString();
      const newPin: PinWithCreator = {
        id: `local-pin-${Date.now()}`,
        user_id: currentUser.id,
        title: input.title,
        description: input.description || null,
        image_url: input.image_url,
        image_path: null,
        category: input.category,
        tags: input.tags,
        destination_url: input.destination_url,
        is_private: input.is_private,
        is_demo: false,
        created_at: now,
        updated_at: now,
        creator: {
          id: currentUser.id,
          username: currentUser.username,
          full_name: currentUser.full_name,
          avatar_url: currentUser.avatar_url,
        },
        likes_count: 0,
        comments_count: 0,
        aspect_class: 'aspect-[3/4]',
      };
      setPins((prev) => [newPin, ...prev]);
      if (input.boardId) {
        setBoards((prev) =>
          prev.map((b) =>
            b.id === input.boardId
              ? {
                  ...b,
                  pin_ids: [newPin.id, ...b.pin_ids],
                  pin_count: b.pin_count + 1,
                  preview_images: [newPin.image_url, ...b.preview_images].slice(0, 3),
                }
              : b,
          ),
        );
      }
      return newPin;
    },
    [currentUser],
  );

  const updatePin = useCallback((pinId: string, input: Partial<CreatePinInput>) => {
    setPins((prev) =>
      prev.map((pin) =>
        pin.id === pinId
          ? {
              ...pin,
              title: input.title ?? pin.title,
              description:
                input.description !== undefined ? input.description : pin.description,
              image_url: input.image_url ?? pin.image_url,
              category: input.category ?? pin.category,
              tags: input.tags ?? pin.tags,
              destination_url:
                input.destination_url !== undefined
                  ? input.destination_url
                  : pin.destination_url,
              is_private: input.is_private ?? pin.is_private,
              updated_at: new Date().toISOString(),
            }
          : pin,
      ),
    );
  }, []);

  const deletePin = useCallback((pinId: string) => {
    setPins((prev) => prev.filter((p) => p.id !== pinId));
    setBoards((prev) =>
      prev.map((b) => {
        if (!b.pin_ids.includes(pinId)) return b;
        const nextIds = b.pin_ids.filter((id) => id !== pinId);
        return { ...b, pin_ids: nextIds, pin_count: nextIds.length };
      }),
    );
  }, []);

  const addComment = useCallback(
    (pinId: string, content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      const newComment: PinComment = {
        id: `local-comment-${Date.now()}`,
        pin_id: pinId,
        user_id: currentUser.id,
        author: {
          id: currentUser.id,
          username: currentUser.username,
          full_name: currentUser.full_name,
          avatar_url: currentUser.avatar_url,
        },
        content: trimmed,
        created_at: new Date().toISOString(),
      };
      setComments((prev) => [newComment, ...prev]);
      setPins((prev) =>
        prev.map((p) =>
          p.id === pinId ? { ...p, comments_count: p.comments_count + 1 } : p,
        ),
      );
    },
    [currentUser],
  );

  const deleteComment = useCallback((commentId: string) => {
    setComments((prev) => {
      const target = prev.find((c) => c.id === commentId);
      if (target) {
        setPins((currentPins) =>
          currentPins.map((p) =>
            p.id === target.pin_id
              ? { ...p, comments_count: Math.max(0, p.comments_count - 1) }
              : p,
          ),
        );
      }
      return prev.filter((c) => c.id !== commentId);
    });
  }, []);

  const updateProfile = useCallback(
    (
      updates: Partial<
        Pick<Profile, 'full_name' | 'username' | 'bio' | 'website_url' | 'avatar_url'>
      >,
    ) => {
      setProfiles((prev) =>
        prev.map((profile) =>
          profile.id === currentUser.id
            ? { ...profile, ...updates, updated_at: new Date().toISOString() }
            : profile,
        ),
      );
    },
    [currentUser.id],
  );

  const value = useMemo(
    () => ({
      currentUser,
      profiles,
      pins,
      boards,
      comments,
      likedPinIds,
      followingUserIds,
      toggleLike,
      toggleFollow,
      savePinToBoard,
      removePinFromBoard,
      createBoard,
      updateBoard,
      deleteBoard,
      createPin,
      updatePin,
      deletePin,
      addComment,
      deleteComment,
      updateProfile,
    }),
    [
      currentUser,
      profiles,
      pins,
      boards,
      comments,
      likedPinIds,
      followingUserIds,
      toggleLike,
      toggleFollow,
      savePinToBoard,
      removePinFromBoard,
      createBoard,
      updateBoard,
      deleteBoard,
      createPin,
      updatePin,
      deletePin,
      addComment,
      deleteComment,
      updateProfile,
    ],
  );

  return <DemoStateContext.Provider value={value}>{children}</DemoStateContext.Provider>;
}

export function useDemoState() {
  const ctx = useContext(DemoStateContext);
  if (!ctx) {
    throw new Error('useDemoState must be used within a DemoStateProvider');
  }
  return ctx;
}
