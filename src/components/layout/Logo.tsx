import { Link } from 'react-router-dom';
import { APP_NAME, ROUTES } from '@/lib/constants';

interface LogoProps {
  to?: string;
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function Logo({ to = ROUTES.LANDING, showTagline = false, size = 'md' }: LogoProps) {
  const textSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl sm:text-3xl' : 'text-xl';
  const markSize = size === 'sm' ? 'h-7 w-7 text-xs' : size === 'lg' ? 'h-10 w-10 text-base' : 'h-8 w-8 text-sm';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <span
        className={`${markSize} inline-flex items-center justify-center rounded-xl bg-accent font-display font-extrabold text-white shadow-sm transition-transform duration-200 group-hover:scale-105`}
        aria-hidden="true"
      >
        B
      </span>
      <span className="flex flex-col leading-none">
        <span className={`${textSize} font-display font-extrabold tracking-tight text-ink`}>
          {APP_NAME}
        </span>
        {showTagline ? (
          <span className="mt-0.5 text-[11px] font-medium tracking-wide text-muted">
            Discover. Save. Create.
          </span>
        ) : null}
      </span>
    </Link>
  );
}
