import type { Session, User } from '@supabase/supabase-js';
import { AppError } from '@/lib/errors';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import {
  loginSchema,
  resetPasswordSchema,
  signupSchema,
  validateOrThrow,
} from '@/lib/validators';

function ensureConfigured() {
  if (!isSupabaseConfigured) {
    throw new AppError(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.',
      'SUPABASE_NOT_CONFIGURED',
      503,
    );
  }
  return getSupabaseClient();
}

export const authService = {
  async signUp(input: {
    email: string;
    password: string;
    username: string;
    fullName: string;
  }): Promise<{ user: User | null; session: Session | null }> {
    const parsed = validateOrThrow(signupSchema, input);
    const client = ensureConfigured();

    const { data, error } = await client.auth.signUp({
      email: parsed.email,
      password: parsed.password,
      options: {
        data: {
          username: parsed.username,
          full_name: parsed.fullName,
        },
      },
    });

    if (error) {
      throw new AppError(error.message, 'AUTH_ERROR', error.status);
    }

    return { user: data.user, session: data.session };
  },

  async signIn(input: {
    email: string;
    password: string;
  }): Promise<{ user: User; session: Session }> {
    const parsed = validateOrThrow(loginSchema, input);
    const client = ensureConfigured();

    const { data, error } = await client.auth.signInWithPassword({
      email: parsed.email,
      password: parsed.password,
    });

    if (error || !data.user || !data.session) {
      throw new AppError(
        error?.message ?? 'Invalid email or password.',
        'AUTH_ERROR',
        error?.status,
      );
    }

    return { user: data.user, session: data.session };
  },

  async signOut(): Promise<void> {
    const client = ensureConfigured();
    const { error } = await client.auth.signOut();
    if (error) {
      throw new AppError(error.message, 'AUTH_ERROR', error.status);
    }
  },

  async sendPasswordReset(email: string, redirectTo?: string): Promise<void> {
    const cleanEmail = email.trim();
    if (!cleanEmail.includes('@')) {
      throw new AppError('Please enter a valid email address.', 'VALIDATION_ERROR', 400);
    }
    const client = ensureConfigured();
    const { error } = await client.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo,
    });
    if (error) {
      throw new AppError(error.message, 'AUTH_ERROR', error.status);
    }
  },

  async updatePassword(input: {
    password: string;
    confirmPassword: string;
  }): Promise<void> {
    const parsed = validateOrThrow(resetPasswordSchema, input);
    const client = ensureConfigured();
    const { error } = await client.auth.updateUser({
      password: parsed.password,
    });
    if (error) {
      throw new AppError(error.message, 'AUTH_ERROR', error.status);
    }
  },

  async getSession(): Promise<Session | null> {
    if (!isSupabaseConfigured) return null;
    const client = getSupabaseClient();
    const { data, error } = await client.auth.getSession();
    if (error) {
      throw new AppError(error.message, 'AUTH_ERROR', error.status);
    }
    return data.session;
  },
};
