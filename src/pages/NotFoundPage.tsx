import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { ROUTES } from '@/lib/constants';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center">
      <Logo to={ROUTES.LANDING} size="lg" />
      <p className="mt-6 text-xs font-bold uppercase tracking-widest text-accent">404</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        The Pin or page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to={ROUTES.HOME}>
          <Button leftIcon={<Compass className="h-4 w-4" />}>Back to Home Feed</Button>
        </Link>
        <Link to={ROUTES.EXPLORE}>
          <Button variant="secondary">Explore</Button>
        </Link>
      </div>
    </div>
  );
}
