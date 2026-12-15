import { AppError } from '@/lib/errors';
import { getSupabaseClient } from '@/lib/supabase';
import { commentCreateSchema, validateOrThrow } from '@/lib/validators';
import type { Profile } from '@/types/database';
import type { PinComment } from '@/types/pin';

export const socialService = {
  async getLikedPinIds(userId: string): Promise<string[]> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('likes')
      .select('pin_id')
      .eq('user_id', userId);

    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }
    return ((data ?? []) as Array<{ pin_id: string }>).map((r) => r.pin_id);
  },

  async likePin(userId: string, pinId: string): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client.from('likes').insert({ user_id: userId, pin_id: pinId });
    if (error && error.code !== '23505') {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }
  },

  async unlikePin(userId: string, pinId: string): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client
      .from('likes')
      .delete()
      .eq('user_id', userId)
      .eq('pin_id', pinId);
    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }
  },

  async listComments(pinId: string): Promise<PinComment[]> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('comments')
      .select(
        `
        id,
        pin_id,
        user_id,
        content,
        created_at,
        author:profiles!comments_user_id_fkey(id, username, full_name, avatar_url)
      `,
      )
      .eq('pin_id', pinId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }

    return ((data ?? []) as unknown as PinComment[]).map((row) => ({
      ...row,
      author: row.author ?? {
        id: row.user_id,
        username: 'user',
        full_name: null,
        avatar_url: null,
      },
    }));
  },

  async addComment(userId: string, pinId: string, content: string): Promise<PinComment> {
    const parsed = validateOrThrow(commentCreateSchema, { pin_id: pinId, content });
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('comments')
      .insert({
        user_id: userId,
        pin_id: parsed.pin_id,
        content: parsed.content,
      })
      .select(
        `
        id,
        pin_id,
        user_id,
        content,
        created_at,
        author:profiles!comments_user_id_fkey(id, username, full_name, avatar_url)
      `,
      )
      .single();

    if (error || !data) {
      throw new AppError(error?.message ?? 'Failed to post comment.', 'UNKNOWN_ERROR');
    }
    return data as unknown as PinComment;
  },

  async deleteComment(commentId: string, userId: string): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client
      .from('comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', userId);
    if (error) {
      throw new AppError(error.message, 'FORBIDDEN', 403);
    }
  },

  async getFollowProfileData(
    profileId: string,
    viewerId?: string,
  ): Promise<{
    followers: Pick<Profile, 'id' | 'username' | 'full_name' | 'avatar_url'>[];
    following: Pick<Profile, 'id' | 'username' | 'full_name' | 'avatar_url'>[];
    isFollowing: boolean;
  }> {
    const client = getSupabaseClient();

    const [{ data: followersRows, error: err1 }, { data: followingRows, error: err2 }] =
      await Promise.all([
        client
          .from('follows')
          .select('follower:profiles!follows_follower_id_fkey(id, username, full_name, avatar_url)')
          .eq('following_id', profileId),
        client
          .from('follows')
          .select('following:profiles!follows_following_id_fkey(id, username, full_name, avatar_url)')
          .eq('follower_id', profileId),
      ]);

    if (err1 || err2) {
      throw new AppError(err1?.message ?? err2?.message ?? 'Failed to load follow data.');
    }

    const followers = ((followersRows ?? []) as unknown as Array<{ follower: Profile | null }>)
      .map((r) => r.follower)
      .filter((p): p is Profile => Boolean(p));

    const following = ((followingRows ?? []) as unknown as Array<{ following: Profile | null }>)
      .map((r) => r.following)
      .filter((p): p is Profile => Boolean(p));

    const isFollowing = viewerId ? followers.some((f) => f.id === viewerId) : false;

    return { followers, following, isFollowing };
  },

  async followUser(followerId: string, followingId: string): Promise<void> {
    if (followerId === followingId) {
      throw new AppError('You cannot follow yourself.', 'VALIDATION_ERROR', 400);
    }
    const client = getSupabaseClient();
    const { error } = await client.from('follows').insert({
      follower_id: followerId,
      following_id: followingId,
    });
    if (error && error.code !== '23505') {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }
  },

  async unfollowUser(followerId: string, followingId: string): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client
      .from('follows')
      .delete()
      .eq('follower_id', followerId)
      .eq('following_id', followingId);
    if (error) {
      throw new AppError(error.message, 'UNKNOWN_ERROR');
    }
  },
};
