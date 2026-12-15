import { AppError } from '@/lib/errors';
import { getSupabaseClient } from '@/lib/supabase';
import { boardCreateSchema, boardUpdateSchema, validateOrThrow } from '@/lib/validators';
import { storageService } from '@/services/storage.service';
import type { Board } from '@/types/database';
import type { BoardWithPreview } from '@/types/board';
import type { PinWithCreator } from '@/types/pin';

interface RawBoardRow extends Board {
  board_pins?: Array<{
    pin_id: string;
    pins?: {
      id: string;
      image_url: string;
      image_path: string | null;
      is_private: boolean;
    } | null;
  }>;
}

async function mapBoardWithPreview(row: RawBoardRow): Promise<BoardWithPreview> {
  const entries = row.board_pins ?? [];
  const pinIds = entries.map((e) => e.pin_id);

  const previewImages = await Promise.all(
    entries
      .slice(0, 3)
      .map(async (entry) => {
        const p = entry.pins;
        if (!p) return null;
        return storageService.resolvePinImageUrl(p.image_url, p.image_path, p.is_private);
      }),
  );

  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    description: row.description,
    cover_image_url: row.cover_image_url,
    is_private: row.is_private,
    created_at: row.created_at,
    updated_at: row.updated_at,
    pin_count: pinIds.length,
    pin_ids: pinIds,
    preview_images: previewImages.filter((url): url is string => Boolean(url)),
  };
}

export const boardService = {
  async listUserBoards(userId: string, includePrivate = true): Promise<BoardWithPreview[]> {
    const client = getSupabaseClient();
    let query = client
      .from('boards')
      .select(
        `
        *,
        board_pins(
          pin_id,
          pins(id, image_url, image_path, is_private)
        )
      `,
      )
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (!includePrivate) {
      query = query.eq('is_private', false);
    }

    const { data, error } = await query;
    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }

    return Promise.all(((data ?? []) as RawBoardRow[]).map(mapBoardWithPreview));
  },

  async getBoardWithPins(
    boardId: string,
  ): Promise<{ board: BoardWithPreview; pins: PinWithCreator[] } | null> {
    const client = getSupabaseClient();
    const { data: boardData, error: boardError } = await client
      .from('boards')
      .select(
        `
        *,
        board_pins(
          pin_id,
          pins(
            *,
            creator:profiles!pins_user_id_fkey(id, username, full_name, avatar_url),
            likes(count),
            comments(count)
          )
        )
      `,
      )
      .eq('id', boardId)
      .maybeSingle();

    if (boardError) {
      throw new AppError(boardError.message, 'UNKNOWN_ERROR');
    }
    if (!boardData) return null;

    type RawBoardDetailPin = PinWithCreator & {
      likes?: Array<{ count: number }>;
      comments?: Array<{ count: number }>;
    };

    const rawBoard = boardData as unknown as Board & {
      board_pins?: Array<{
        pin_id: string;
        pins?: RawBoardDetailPin | null;
      }>;
    };

    const board = await mapBoardWithPreview(rawBoard);
    const pins: PinWithCreator[] = await Promise.all(
      (rawBoard.board_pins ?? [])
        .map((bp) => bp.pins)
        .filter((p): p is RawBoardDetailPin => Boolean(p))
        .map(async (p) => ({
          ...p,
          image_url: await storageService.resolvePinImageUrl(
            p.image_url,
            p.image_path,
            p.is_private,
          ),
          tags: p.tags ?? [],
          likes_count: p.likes?.[0]?.count ?? 0,
          comments_count: p.comments?.[0]?.count ?? 0,
        })),
    );

    return { board, pins };
  },

  async createBoard(
    userId: string,
    input: { title: string; description?: string | null; is_private?: boolean },
  ): Promise<BoardWithPreview> {
    const parsed = validateOrThrow(boardCreateSchema, input);
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('boards')
      .insert({
        user_id: userId,
        title: parsed.title,
        description: parsed.description || null,
        is_private: parsed.is_private,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new AppError(error?.message ?? 'Failed to create board.', 'UNKNOWN_ERROR');
    }
    return mapBoardWithPreview({ ...(data as Board), board_pins: [] });
  },

  async updateBoard(
    boardId: string,
    userId: string,
    updates: Partial<{ title: string; description: string | null; is_private: boolean }>,
  ): Promise<Board> {
    const parsed = validateOrThrow(boardUpdateSchema, updates);
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('boards')
      .update(parsed)
      .eq('id', boardId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (error || !data) {
      throw new AppError(
        error?.message ?? 'Board not found or permission denied.',
        'FORBIDDEN',
        403,
      );
    }
    return data as Board;
  },

  async deleteBoard(boardId: string, userId: string): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client
      .from('boards')
      .delete()
      .eq('id', boardId)
      .eq('user_id', userId);

    if (error) {
      throw new AppError(error.message, 'FORBIDDEN', 403);
    }
  },

  async addPinToBoard(boardId: string, pinId: string, addedBy: string): Promise<boolean> {
    const client = getSupabaseClient();
    const { error } = await client.from('board_pins').insert({
      board_id: boardId,
      pin_id: pinId,
      added_by: addedBy,
    });

    if (error) {
      if (error.code === '23505') {
        return false; // Already saved in this board
      }
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }
    return true;
  },

  async removePinFromBoard(boardId: string, pinId: string): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client
      .from('board_pins')
      .delete()
      .eq('board_id', boardId)
      .eq('pin_id', pinId);

    if (error) {
      throw new AppError(error.message, 'FORBIDDEN', 403);
    }
  },
};
