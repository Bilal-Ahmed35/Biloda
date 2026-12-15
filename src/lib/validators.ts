import { z } from 'zod';
import { AppError } from '@/lib/errors';

export const ALLOWED_PIN_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const ALLOWED_AVATAR_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_PIN_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_AVATAR_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const signupSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(80),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters.')
    .max(40)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username may only contain letters, numbers, and underscores.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string(),
  })
  .refine((val) => val.password === val.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const profileUpdateSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters.')
    .max(40)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username may only contain letters, numbers, and underscores.'),
  full_name: z.string().trim().max(80).nullable().optional(),
  bio: z.string().trim().max(300).nullable().optional(),
  website_url: z
    .string()
    .trim()
    .url('Please enter a valid URL (including https://).')
    .or(z.literal(''))
    .nullable()
    .optional(),
  avatar_url: z.string().trim().url().or(z.literal('')).nullable().optional(),
});

export const pinCreateSchema = z.object({
  title: z.string().trim().min(1, 'Pin title is required.').max(150),
  description: z.string().trim().max(1000).nullable().optional(),
  image_url: z.string().trim().min(1, 'Pin image is required.'),
  image_path: z.string().trim().nullable().optional(),
  category: z.string().trim().min(1, 'Category is required.'),
  tags: z.array(z.string().trim().min(1).max(32)).max(15).default([]),
  destination_url: z
    .string()
    .trim()
    .url('Destination URL must be a valid URL.')
    .or(z.literal(''))
    .nullable()
    .optional(),
  is_private: z.boolean().default(false),
});

export const pinUpdateSchema = pinCreateSchema.partial();

export const boardCreateSchema = z.object({
  title: z.string().trim().min(1, 'Board title is required.').max(100),
  description: z.string().trim().max(500).nullable().optional(),
  is_private: z.boolean().default(false),
});

export const boardUpdateSchema = boardCreateSchema.partial();

export const commentCreateSchema = z.object({
  pin_id: z.string().uuid('Invalid Pin ID.'),
  content: z
    .string()
    .trim()
    .min(1, 'Comment cannot be empty.')
    .max(500, 'Comment must be 500 characters or less.'),
});

export function validateOrThrow<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new AppError(
      firstIssue?.message ?? 'Validation failed.',
      'VALIDATION_ERROR',
      400,
      result.error.flatten(),
    );
  }
  return result.data;
}

export function validateImageFile(
  file: Pick<File, 'type' | 'size' | 'name'>,
  kind: 'pin' | 'avatar',
): void {
  const allowedTypes: readonly string[] =
    kind === 'avatar' ? ALLOWED_AVATAR_MIME_TYPES : ALLOWED_PIN_MIME_TYPES;
  const maxSize =
    kind === 'avatar' ? MAX_AVATAR_FILE_SIZE_BYTES : MAX_PIN_FILE_SIZE_BYTES;

  if (!allowedTypes.includes(file.type)) {
    throw new AppError(
      `Unsupported image type "${file.type || 'unknown'}". Allowed: ${allowedTypes.join(', ')}.`,
      'VALIDATION_ERROR',
      400,
    );
  }

  if (file.size <= 0 || file.size > maxSize) {
    const maxMb = Math.round(maxSize / (1024 * 1024));
    throw new AppError(
      `Image file "${file.name}" must be between 1 byte and ${maxMb} MB.`,
      'VALIDATION_ERROR',
      400,
    );
  }
}
