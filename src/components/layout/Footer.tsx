import { Link } from 'react-router-dom';
import { APP_NAME, APP_TAGLINE, ROUTES } from '@/lib/constants';
import { Logo } from '@/components/layout/Logo';

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
        <div>
          <Logo to={ROUTES.LANDING} size="sm" />
          <p className="mt-2 text-xs text-muted">
            {APP_NAME} — {APP_TAGLINE} Built for visual discovery and smart project planning.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-ink-secondary">
          <Link to={ROUTES.EXPLORE} className="hover:text-ink">
            Explore
          </Link>
          <Link to={ROUTES.AI_PLANNER} className="hover:text-ink">
            AI Planner
          </Link>
          <Link to={ROUTES.COMPARE} className="hover:text-ink">
            Smart Compare
          </Link>
          <Link to={ROUTES.LOGIN} className="hover:text-ink">
            Log in
          </Link>
          <Link to={ROUTES.SIGNUP} className="hover:text-ink">
            Sign up
          </Link>
        </div>
      </div>
    </footer>
  );
}
