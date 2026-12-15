import { NavLink } from 'react-router-dom';
import {
  Home,
  Compass,
  PlusSquare,
  Bookmark,
  Sparkles,
  GitCompare,
  Settings,
} from 'lucide-react';
import { ROUTES } from '@/lib/constants';
import { Logo } from '@/components/layout/Logo';

const NAV_ITEMS = [
  { to: ROUTES.HOME, label: 'Home', icon: Home },
  { to: ROUTES.EXPLORE, label: 'Explore', icon: Compass },
  { to: ROUTES.PIN_NEW, label: 'Create', icon: PlusSquare },
  { to: ROUTES.BOARDS, label: 'Boards', icon: Bookmark },
  { to: ROUTES.AI_PLANNER, label: 'AI Planner', icon: Sparkles },
  { to: ROUTES.COMPARE, label: 'Compare', icon: GitCompare },
];

export function Sidebar() {
  return (
    <aside
      aria-label="Primary sidebar navigation"
      className="fixed inset-y-0 left-0 z-30 hidden w-[72px] flex-col items-center justify-between border-r border-border bg-surface py-4 md:flex"
    >
      <div className="flex flex-col items-center gap-6">
        <LinkMark />
        <nav className="flex flex-col items-center gap-2">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={label}
              aria-label={label}
              className={({ isActive }) =>
                `group relative flex h-12 w-12 items-center justify-center rounded-2xl transition-colors ${
                  isActive
                    ? 'bg-ink text-white shadow-sm'
                    : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span className="pointer-events-none absolute left-14 z-40 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100">
                {label}
              </span>
            </NavLink>
          ))}
        </nav>
      </div>

      <NavLink
        to={ROUTES.SETTINGS}
        title="Settings"
        aria-label="Settings"
        className={({ isActive }) =>
          `group relative flex h-12 w-12 items-center justify-center rounded-2xl transition-colors ${
            isActive
              ? 'bg-ink text-white'
              : 'text-ink-secondary hover:bg-surface-muted hover:text-ink'
          }`
        }
      >
        <Settings className="h-5 w-5" />
        <span className="pointer-events-none absolute left-14 z-40 whitespace-nowrap rounded-lg bg-ink px-2.5 py-1 text-xs font-medium text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100">
          Settings
        </span>
      </NavLink>
    </aside>
  );
}

function LinkMark() {
  return (
    <div className="flex h-10 w-10 items-center justify-center">
      <Logo to={ROUTES.HOME} size="sm" />
    </div>
  );
}
