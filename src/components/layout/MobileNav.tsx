import { NavLink } from 'react-router-dom';
import { Home, Compass, PlusCircle, Bookmark, User } from 'lucide-react';
import { ROUTES } from '@/lib/constants';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';

export function MobileNav() {
  const { currentUser } = useDemoState();
  const { user, profile, isConfigured } = useAuth();

  const profilePath = isConfigured
    ? profile?.username
      ? `/profile/${profile.username}`
      : user
        ? ROUTES.SETTINGS
        : ROUTES.LOGIN
    : `/profile/${currentUser.username}`;

  const items = [
    { to: ROUTES.HOME, label: 'Home', icon: Home },
    { to: ROUTES.EXPLORE, label: 'Explore', icon: Compass },
    { to: ROUTES.PIN_NEW, label: 'Create', icon: PlusCircle },
    { to: ROUTES.SAVED, label: 'Saved', icon: Bookmark },
    { to: profilePath, label: 'Profile', icon: User },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-border bg-surface/95 px-2 backdrop-blur-md md:hidden"
    >
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold transition-colors ${
              isActive ? 'text-ink' : 'text-muted hover:text-ink'
            }`
          }
        >
          <Icon className="h-5 w-5" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
