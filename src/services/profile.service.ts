import { AppError } from '@/lib/errors';
import { getSupabaseClient } from '@/lib/supabase';
import { profileUpdateSchema, validateOrThrow } from '@/lib/validators';
import type { Profile } from '@/types/database';

export const profileService = {
  async getById(userId: string): Promise<Profile | null> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }
    return data as Profile | null;
  },

  async getByUsername(username: string): Promise<Profile | null> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .eq('username', username)
      .maybeSingle();

    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }
    return data as Profile | null;
  },

  async updateProfile(
    userId: string,
    updates: {
      username: string;
      full_name?: string | null;
      bio?: string | null;
      website_url?: string | null;
      avatar_url?: string | null;
    },
  ): Promise<Profile> {
    const parsed = validateOrThrow(profileUpdateSchema, updates);
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('profiles')
      .update({
        username: parsed.username,
        full_name: parsed.full_name || null,
        bio: parsed.bio || null,
        website_url: parsed.website_url || null,
        avatar_url: parsed.avatar_url || null,
      })
      .eq('id', userId)
      .select('*')
      .single();

    if (error || !data) {
      throw new AppError(error?.message ?? 'Failed to update profile.', 'UNKNOWN_ERROR');
    }
    return data as Profile;
  },
};
