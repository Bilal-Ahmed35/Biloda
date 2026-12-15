import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetSupabaseClient = vi.fn();

vi.mock('@/lib/supabase', () => ({
  isSupabaseConfigured: true,
  getSupabaseClient: () => mockGetSupabaseClient(),
  supabase: null,
}));

import { pinService } from '@/services/pin.service';
import { boardService } from '@/services/board.service';
import { socialService } from '@/services/social.service';
import { PRIVATE_IMAGE_PREFIX, storageService } from '@/services/storage.service';

describe('Phase 5 Core Functionality Services', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a public Pin with Zod validation and returns mapped creator', async () => {
    const mockRow = {
      id: '11111111-1111-1111-1111-111111111111',
      user_id: 'user-1',
      title: 'Minimalist Oak Desk',
      description: 'Solid oak workspace',
      image_url: 'https://cdn.example.com/desk.jpg',
      image_path: 'user-1/desk.jpg',
      category: 'DIY Projects',
      tags: ['oak', 'desk'],
      destination_url: null,
      is_private: false,
      is_demo: false,
      created_at: '2026-12-10T00:00:00Z',
      updated_at: '2026-12-10T00:00:00Z',
      creator: { id: 'user-1', username: 'bilal', full_name: 'Bilal', avatar_url: null },
      likes: [{ count: 0 }],
      comments: [{ count: 0 }],
    };

    const single = vi.fn().mockResolvedValue({ data: mockRow, error: null });
    const select = vi.fn(() => ({ single }));
    const insert = vi.fn(() => ({ select }));
    mockGetSupabaseClient.mockReturnValue({ from: vi.fn(() => ({ insert })) });

    const pin = await pinService.createPin('user-1', {
      title: 'Minimalist Oak Desk',
      description: 'Solid oak workspace',
      image_url: 'https://cdn.example.com/desk.jpg',
      image_path: 'user-1/desk.jpg',
      category: 'DIY Projects',
      tags: ['oak', 'desk'],
    });

    expect(pin.title).toBe('Minimalist Oak Desk');
    expect(pin.creator.username).toBe('bilal');
    expect(pin.is_demo).toBe(false);
  });

  it('resolves private:// image URLs via fresh signed URLs without storing expiring tokens', async () => {
    const createSignedUrl = vi
      .fn()
      .mockResolvedValue({ data: { signedUrl: 'https://signed.example.com/fresh' }, error: null });
    mockGetSupabaseClient.mockReturnValue({
      storage: { from: vi.fn(() => ({ createSignedUrl })) },
    });

    const resolved = await storageService.resolvePinImageUrl(
      `${PRIVATE_IMAGE_PREFIX}user-1/secret.png`,
      'user-1/secret.png',
      true,
    );

    expect(resolved).toBe('https://signed.example.com/fresh');
    expect(createSignedUrl).toHaveBeenCalledWith('user-1/secret.png', 3600);
  });

  it('handles duplicate addPinToBoard gracefully (PostgreSQL 23505)', async () => {
    const insert = vi.fn().mockResolvedValue({ error: { code: '23505', message: 'duplicate' } });
    mockGetSupabaseClient.mockReturnValue({ from: vi.fn(() => ({ insert })) });

    const added = await boardService.addPinToBoard('board-1', 'pin-1', 'user-1');
    expect(added).toBe(false);
  });

  it('handles duplicate likePin gracefully and validates comments', async () => {
    const insert = vi.fn().mockResolvedValue({ error: { code: '23505', message: 'duplicate' } });
    mockGetSupabaseClient.mockReturnValue({ from: vi.fn(() => ({ insert })) });

    await expect(socialService.likePin('user-1', 'pin-1')).resolves.toBeUndefined();
    await expect(
      socialService.addComment('user-1', 'not-a-uuid', 'Nice!'),
    ).rejects.toThrow(/Invalid Pin ID/i);
  });

  it('deletes Pin and cleans up its Storage object', async () => {
    const eq2 = vi.fn().mockResolvedValue({ error: null });
    const eq1 = vi.fn(() => ({ eq: eq2 }));
    const del = vi.fn(() => ({ eq: eq1 }));
    const remove = vi.fn().mockResolvedValue({ error: null });

    mockGetSupabaseClient.mockReturnValue({
      from: vi.fn(() => ({ delete: del })),
      storage: { from: vi.fn(() => ({ remove })) },
    });

    await pinService.deletePin('pin-1', 'user-1', 'user-1/photo.jpg', false);
    expect(remove).toHaveBeenCalledWith(['user-1/photo.jpg']);
  });
});
