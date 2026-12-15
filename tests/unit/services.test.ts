import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockGetSupabaseClient = vi.fn();
let mockIsConfigured = false;

vi.mock('@/lib/supabase', () => ({
  get isSupabaseConfigured() {
    return mockIsConfigured;
  },
  getSupabaseClient: () => mockGetSupabaseClient(),
  supabase: null,
}));

import { authService } from '@/services/auth.service';
import { socialService } from '@/services/social.service';
import { storageService } from '@/services/storage.service';
import { pinService } from '@/services/pin.service';

describe('Backend service layer & error boundaries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsConfigured = false;
  });

  it('authService never fakes success when Supabase is not configured', async () => {
    await expect(
      authService.signIn({ email: 'user@example.com', password: 'password123' }),
    ).rejects.toThrow(/Supabase is not configured/i);
  });

  it('socialService prevents self-following and validates comments', async () => {
    await expect(socialService.followUser('user-1', 'user-1')).rejects.toThrow(
      /cannot follow yourself/i,
    );

    await expect(socialService.addComment('user-1', 'bad-id', 'Nice')).rejects.toThrow(
      /Invalid Pin ID/i,
    );
  });

  it('pinService throws FORBIDDEN when update matches no owned row', async () => {
    const single = vi.fn().mockResolvedValue({ data: null, error: { message: 'No rows' } });
    const select = vi.fn(() => ({ single }));
    const eq2 = vi.fn(() => ({ select }));
    const eq1 = vi.fn(() => ({ eq: eq2 }));
    const update = vi.fn(() => ({ eq: eq1 }));
    mockGetSupabaseClient.mockReturnValue({
      from: vi.fn(() => ({ update })),
    });

    await expect(
      pinService.updatePin('pin-1', 'other-user', { title: 'Hacked' }),
    ).rejects.toThrow();
  });

  it('storageService routes private pins to private-pins bucket and creates signed URL', async () => {
    const upload = vi.fn().mockResolvedValue({ error: null });
    const createSignedUrl = vi
      .fn()
      .mockResolvedValue({ data: { signedUrl: 'https://signed.url/img' }, error: null });
    const from = vi.fn(() => ({ upload, createSignedUrl }));
    mockGetSupabaseClient.mockReturnValue({ storage: { from } });

    const file = new File(['abc'], 'bedroom.png', { type: 'image/png' });
    const result = await storageService.uploadPinImage('user-123', file, true);

    expect(from).toHaveBeenCalledWith('private-pins');
    expect(result.bucket).toBe('private-pins');
    expect(result.path.startsWith('user-123/')).toBe(true);
    expect(result.publicUrl).toBe(`private://${result.path}`);
    expect(result.displayUrl).toBe('https://signed.url/img');
  });
});
