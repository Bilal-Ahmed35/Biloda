import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import { isSupabaseConfigured } from '@/lib/supabase';
import { authService } from '@/services/auth.service';
import { Logo } from '@/components/layout/Logo';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/hooks/useToast';

export function SignupPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const { session } = await authService.signUp({
        fullName,
        username,
        email,
        password,
      });

      if (session) {
        showToast('Account created! Welcome to BILODA.', 'success');
        navigate(ROUTES.HOME, { replace: true });
      } else {
        showToast(
          'Account created! Please check your email to verify your address.',
          'info',
        );
        navigate(ROUTES.LOGIN);
      }
    } catch (err) {
      setError(normalizeError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-border bg-surface p-8 shadow-modal">
        <div className="flex flex-col items-center text-center">
          <Logo to={ROUTES.LANDING} size="lg" />
          <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">
            Join BILODA
          </h1>
          <p className="mt-1 text-sm text-muted">
            Discover ideas, organize Boards, and plan real-world projects.
          </p>
        </div>

        {!isSupabaseConfigured ? (
          <div className="mt-5 rounded-2xl border border-brand-amber/30 bg-amber-50/70 p-3 text-xs text-ink-secondary">
            Supabase credentials are not configured in <code>.env</code> yet. Add your project
            keys to enable account registration.
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            label="Full Name"
            placeholder="Bilal Ahmad"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <Input
            label="Username"
            placeholder="bilal_studio"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            label="Password"
            type="password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error ? <p className="text-xs font-medium text-accent">{error}</p> : null}

          <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
            Create Account
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-muted">
          Already have an account?{' '}
          <Link to={ROUTES.LOGIN} className="font-bold text-ink hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
