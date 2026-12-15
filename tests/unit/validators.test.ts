import { describe, expect, it } from 'vitest';
import {
  boardCreateSchema,
  commentCreateSchema,
  loginSchema,
  MAX_AVATAR_FILE_SIZE_BYTES,
  MAX_PIN_FILE_SIZE_BYTES,
  pinCreateSchema,
  resetPasswordSchema,
  signupSchema,
  validateImageFile,
  validateOrThrow,
} from '@/lib/validators';

describe('Zod input & file validators', () => {
  it('validates signup and rejects short passwords or invalid usernames', () => {
    expect(() =>
      validateOrThrow(signupSchema, {
        fullName: 'Bilal Ahmad',
        username: 'bilal_studio',
        email: 'bilal@example.com',
        password: 'password123',
      }),
    ).not.toThrow();

    expect(() =>
      validateOrThrow(signupSchema, {
        fullName: 'B',
        username: 'bad user!',
        email: 'not-an-email',
        password: '123',
      }),
    ).toThrow();
  });

  it('validates login and reset password matching', () => {
    expect(() =>
      validateOrThrow(loginSchema, { email: 'a@b.com', password: 'secret' }),
    ).not.toThrow();

    expect(() =>
      validateOrThrow(resetPasswordSchema, {
        password: 'password123',
        confirmPassword: 'different123',
      }),
    ).toThrow(/do not match/i);
  });

  it('validates pin, board, and comment payloads', () => {
    const pin = validateOrThrow(pinCreateSchema, {
      title: 'Oak Desk',
      image_url: 'https://example.com/desk.jpg',
      category: 'DIY Projects',
      tags: ['walnut', 'desk'],
    });
    expect(pin.is_private).toBe(false);

    expect(() => validateOrThrow(boardCreateSchema, { title: '   ' })).toThrow();
    expect(() =>
      validateOrThrow(commentCreateSchema, {
        pin_id: 'not-a-uuid',
        content: 'Nice!',
      }),
    ).toThrow();
  });

  it('enforces image MIME types and size limits for pins and avatars', () => {
    expect(() =>
      validateImageFile(
        { name: 'photo.jpg', type: 'image/jpeg', size: 1024 * 500 },
        'pin',
      ),
    ).not.toThrow();

    expect(() =>
      validateImageFile(
        { name: 'script.exe', type: 'application/octet-stream', size: 512 },
        'pin',
      ),
    ).toThrow(/Unsupported image type/i);

    expect(() =>
      validateImageFile(
        { name: 'huge.png', type: 'image/png', size: MAX_PIN_FILE_SIZE_BYTES + 1 },
        'pin',
      ),
    ).toThrow(/10 MB/i);

    expect(() =>
      validateImageFile(
        { name: 'avatar.webp', type: 'image/webp', size: MAX_AVATAR_FILE_SIZE_BYTES + 1 },
        'avatar',
      ),
    ).toThrow(/5 MB/i);
  });
});
