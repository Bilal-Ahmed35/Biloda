import { AppError } from '@/lib/errors';
import { getSupabaseClient } from '@/lib/supabase';
import { pinCreateSchema, pinUpdateSchema, validateOrThrow } from '@/lib/validators';
import { storageService } from '@/services/storage.service';
import type { Pin } from '@/types/database';
import type { PinWithCreator } from '@/types/pin';

export interface PinQueryOptions {
  category?: string;
  search?: string;
  sort?: 'recent' | 'popular' | 'trending';
  limit?: number;
  offset?: number;
}

interface RawPinRow extends Pin {
  creator?: {
    id: string;
    username: string;
    full_name: string | null;
    avatar_url: string | null;
  } | null;
  likes?: Array<{ count: number }>;
  comments?: Array<{ count: number }>;
}

const PIN_SELECT_WITH_RELATIONS = `
  *,
  creator:profiles!pins_user_id_fkey(id, username, full_name, avatar_url),
  likes(count),
  comments(count)
`;

async function mapRawPin(row: RawPinRow): Promise<PinWithCreator> {
  const resolvedUrl = await storageService.resolvePinImageUrl(
    row.image_url,
    row.image_path,
    row.is_private,
  );

  return {
    id: row.id,
    user_id: row.user_id,
    title: row.title,
    description: row.description,
    image_url: resolvedUrl,
    image_path: row.image_path,
    category: row.category,
    tags: row.tags ?? [],
    destination_url: row.destination_url,
    is_private: row.is_private,
    is_demo: row.is_demo,
    created_at: row.created_at,
    updated_at: row.updated_at,
    creator: row.creator ?? {
      id: row.user_id,
      username: 'creator',
      full_name: null,
      avatar_url: null,
    },
    likes_count: row.likes?.[0]?.count ?? 0,
    comments_count: row.comments?.[0]?.count ?? 0,
  };
}

export const pinService = {
  async listPublicPins(options: PinQueryOptions = {}): Promise<PinWithCreator[]> {
    const client = getSupabaseClient();
    const limit = options.limit ?? 24;
    const offset = options.offset ?? 0;

    let query = client
      .from('pins')
      .select(PIN_SELECT_WITH_RELATIONS)
      .eq('is_private', false)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (options.category && options.category !== 'All') {
      query = query.eq('category', options.category);
    }

    if (options.search?.trim()) {
      const term = options.search.trim().replace(/,/g, ' ');
      query = query.or(
        `title.ilike.%${term}%,description.ilike.%${term}%,category.ilike.%${term}%,tags.cs.{${term.toLowerCase()}}`,
      );
    }

    const { data, error } = await query;
    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }

    const mapped = await Promise.all(((data ?? []) as RawPinRow[]).map(mapRawPin));

    if (options.sort === 'popular') {
      return mapped.sort((a, b) => b.likes_count - a.likes_count);
    }
    if (options.sort === 'trending') {
      return mapped.sort(
        (a, b) =>
          b.likes_count + b.comments_count * 3 - (a.likes_count + a.comments_count * 3),
      );
    }
    return mapped;
  },

  async listUserCreatedPins(userId: string, includePrivate = false): Promise<PinWithCreator[]> {
    const client = getSupabaseClient();
    let query = client
      .from('pins')
      .select(PIN_SELECT_WITH_RELATIONS)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (!includePrivate) {
      query = query.eq('is_private', false);
    }

    const { data, error } = await query;
    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }
    return Promise.all(((data ?? []) as RawPinRow[]).map(mapRawPin));
  },

  async listSavedPinsForUser(userId: string): Promise<PinWithCreator[]> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('board_pins')
      .select(
        `
        pin_id,
        board:boards!board_pins_board_id_fkey(user_id),
        pin:pins!board_pins_pin_id_fkey(
          *,
          creator:profiles!pins_user_id_fkey(id, username, full_name, avatar_url),
          likes(count),
          comments(count)
        )
      `,
      )
      .eq('boards.user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }

    const seen = new Set<string>();
    const uniquePins: RawPinRow[] = [];

    for (const row of (data ?? []) as unknown as Array<{ pin: RawPinRow | null }>) {
      if (row.pin && !seen.has(row.pin.id)) {
        seen.add(row.pin.id);
        uniquePins.push(row.pin);
      }
    }

    return Promise.all(uniquePins.map(mapRawPin));
  },

  async getById(pinId: string): Promise<PinWithCreator | null> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('pins')
      .select(PIN_SELECT_WITH_RELATIONS)
      .eq('id', pinId)
      .maybeSingle();

    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }
    if (!data) return null;
    return mapRawPin(data as RawPinRow);
  },

  async getSearchSuggestions(
    queryText: string,
  ): Promise<Array<{ label: string; type: 'Pin' | 'Category' | 'Tag' }>> {
    const client = getSupabaseClient();
    const trimmed = queryText.trim();
    if (!trimmed) return [];

    const { data, error } = await client
      .from('pins')
      .select('title, category, tags')
      .eq('is_private', false)
      .or(`title.ilike.%${trimmed}%,category.ilike.%${trimmed}%`)
      .limit(8);

    if (error || !data) return [];

    const results: Array<{ label: string; type: 'Pin' | 'Category' | 'Tag' }> = [];
    const seen = new Set<string>();

    for (const row of data as Array<{ title: string; category: string; tags: string[] }>) {
      if (!seen.has(row.title)) {
        seen.add(row.title);
        results.push({ label: row.title, type: 'Pin' });
      }
      for (const tag of row.tags ?? []) {
        if (tag.toLowerCase().includes(trimmed.toLowerCase()) && !seen.has(tag)) {
          seen.add(tag);
          results.push({ label: tag, type: 'Tag' });
        }
      }
    }

    return results.slice(0, 6);
  },

  async createPin(
    userId: string,
    input: {
      title: string;
      description?: string | null;
      image_url: string;
      image_path?: string | null;
      category: string;
      tags?: string[];
      destination_url?: string | null;
      is_private?: boolean;
    },
  ): Promise<PinWithCreator> {
    const parsed = validateOrThrow(pinCreateSchema, input);
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('pins')
      .insert({
        user_id: userId,
        title: parsed.title,
        description: parsed.description || null,
        image_url: parsed.image_url,
        image_path: parsed.image_path || null,
        category: parsed.category,
        tags: parsed.tags,
        destination_url: parsed.destination_url || null,
        is_private: parsed.is_private,
        is_demo: false,
      })
      .select(PIN_SELECT_WITH_RELATIONS)
      .single();

    if (error || !data) {
      throw new AppError(error?.message ?? 'Failed to create Pin.', 'UNKNOWN_ERROR');
    }
    return mapRawPin(data as RawPinRow);
  },

  async updatePin(
    pinId: string,
    userId: string,
    updates: Partial<{
      title: string;
      description: string | null;
      image_url: string;
      image_path: string | null;
      category: string;
      tags: string[];
      destination_url: string | null;
      is_private: boolean;
    }>,
  ): Promise<PinWithCreator> {
    const parsed = validateOrThrow(pinUpdateSchema, updates);
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('pins')
      .update(parsed)
      .eq('id', pinId)
      .eq('user_id', userId)
      .select(PIN_SELECT_WITH_RELATIONS)
      .single();

    if (error || !data) {
      throw new AppError(
        error?.message ?? 'Pin not found or you do not have permission to edit it.',
        'FORBIDDEN',
        403,
      );
    }
    return mapRawPin(data as RawPinRow);
  },

  async deletePin(pinId: string, userId: string, imagePath?: string | null, isPrivate = false): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client
      .from('pins')
      .delete()
      .eq('id', pinId)
      .eq('user_id', userId);

    if (error) {
      throw new AppError(error.message, 'FORBIDDEN', 403);
    }

    if (imagePath) {
      const bucket = isPrivate ? 'private-pins' : 'pins';
      await storageService.deleteImage(bucket, imagePath).catch(() => {});
    }
  },
};
