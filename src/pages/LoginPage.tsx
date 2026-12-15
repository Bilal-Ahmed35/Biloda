import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import { isSupabaseConfigured } from '@/lib/supabase';
import { authService } from '@/services/auth.service';
import { Logo } from '@/components/layout/Logo';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/hooks/useToast';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const fromPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ??
    ROUTES.HOME;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      if (forgotMode) {
        const redirectTo = `${window.location.origin}${ROUTES.RESET_PASSWORD}`;
        await authService.sendPasswordReset(email, redirectTo);
        showToast('Password reset email sent. Check your inbox.', 'success');
        setForgotMode(false);
        return;
      }

      await authService.signIn({ email, password });
      showToast('Signed in successfully.', 'success');
      navigate(fromPath, { replace: true });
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
            {forgotMode ? 'Reset your password' : 'Welcome back to BILODA'}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {forgotMode
              ? 'Enter your account email to receive a recovery link.'
              : 'Log in to access your saved Pins, Boards, and AI plans.'}
          </p>
        </div>

        {!isSupabaseConfigured ? (
          <div className="mt-5 rounded-2xl border border-brand-amber/30 bg-amber-50/70 p-3 text-xs text-ink-secondary">
            Supabase credentials are not configured in <code>.env</code> yet. Configure{' '}
            <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> for live
            authentication, or browse using Demo Guest below.
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {!forgotMode ? (
            <Input
              label="Password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          ) : null}

          {error ? <p className="text-xs font-medium text-accent">{error}</p> : null}

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => {
                setForgotMode((prev) => !prev);
                setError('');
              }}
              className="font-semibold text-ink-secondary hover:text-ink hover:underline"
            >
              {forgotMode ? 'Back to log in' : 'Forgot password?'}
            </button>
            {!isSupabaseConfigured ? (
              <Link to={ROUTES.HOME} className="font-semibold text-accent hover:underline">
                Continue as Demo Guest
              </Link>
            ) : null}
          </div>

          <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
            {forgotMode ? 'Send Reset Link' : 'Log in'}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-muted">
          New to BILODA?{' '}
          <Link to={ROUTES.SIGNUP} className="font-bold text-ink hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
