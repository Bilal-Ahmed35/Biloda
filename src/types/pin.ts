import type { Pin, Profile } from '@/types/database';

export interface PinWithCreator extends Pin {
  creator: Pick<Profile, 'id' | 'username' | 'full_name' | 'avatar_url'>;
  likes_count: number;
  comments_count: number;
  aspect_class?: string;
}

export interface PinComment {
  id: string;
  pin_id: string;
  user_id: string;
  author: Pick<Profile, 'id' | 'username' | 'full_name' | 'avatar_url'>;
  content: string;
  created_at: string;
}
