import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/lib/constants';
import { normalizeError } from '@/lib/errors';
import { authService } from '@/services/auth.service';
import { Logo } from '@/components/layout/Logo';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/hooks/useToast';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      await authService.updatePassword({ password, confirmPassword: confirm });
      showToast('Password updated! Please log in with your new password.', 'success');
      navigate(ROUTES.LOGIN);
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
            Set a new password
          </h1>
          <p className="mt-1 text-sm text-muted">Choose a strong password for your account.</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <Input
            label="New Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Input
            label="Confirm Password"
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
          {error ? <p className="text-xs font-medium text-accent">{error}</p> : null}
          <Button type="submit" className="w-full" size="lg" isLoading={isSubmitting}>
            Update Password
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-muted">
          <Link to={ROUTES.LOGIN} className="font-bold text-ink hover:underline">
            Return to log in
          </Link>
        </p>
      </div>
    </div>
  );
}
