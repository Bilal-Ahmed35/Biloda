import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  Bookmark,
  Sparkles,
  GitCompare,
  Settings,
  User,
  LogOut,
  X,
} from 'lucide-react';
import { PIN_CATEGORIES, ROUTES } from '@/lib/constants';
import { useDemoState } from '@/context/DemoStateContext';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { pinService } from '@/services/pin.service';
import { Logo } from '@/components/layout/Logo';
import { UserAvatar } from '@/components/ui/UserAvatar';

export function Navbar() {
  const navigate = useNavigate();
  const { currentUser, pins } = useDemoState();
  const { user, profile, signOut, isConfigured } = useAuth();
  const { showToast } = useToast();
  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [liveSuggestions, setLiveSuggestions] = useState<
    Array<{ label: string; type: 'Pin' | 'Category' | 'Tag' }>
  >([]);

  const activeUser = isConfigured ? profile : currentUser;
  const isAuthenticated = Boolean(isConfigured && user);

  useEffect(() => {
    if (!isConfigured) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setLiveSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      pinService
        .getSearchSuggestions(trimmed)
        .then(setLiveSuggestions)
        .catch(() => setLiveSuggestions([]));
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query, isConfigured]);

  const suggestions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return PIN_CATEGORIES.slice(0, 5).map((cat) => ({
        label: cat,
        type: 'Category' as const,
      }));
    }
    if (isConfigured) {
      return liveSuggestions;
    }
    const matchingTags = Array.from(
      new Set(
        pins.flatMap((p) => p.tags).filter((tag) => tag.toLowerCase().includes(trimmed)),
      ),
    ).slice(0, 3);
    const matchingTitles = pins
      .filter((p) => p.title.toLowerCase().includes(trimmed))
      .slice(0, 3)
      .map((p) => p.title);

    return [
      ...matchingTitles.map((label) => ({ label, type: 'Pin' as const })),
      ...matchingTags.map((label) => ({ label, type: 'Tag' as const })),
    ].slice(0, 6);
  }, [query, pins, isConfigured, liveSuggestions]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    setShowSuggestions(false);
    if (trimmed) {
      navigate(`${ROUTES.SEARCH}?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate(ROUTES.SEARCH);
    }
  };

  return (
    <header className="sticky top-0 z-20 border-b border-border/80 bg-surface/95 backdrop-blur-md">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <div className="md:hidden">
          <Logo to={ROUTES.HOME} size="sm" />
        </div>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Quick links">
          <Link
            to={ROUTES.HOME}
            className="rounded-pill px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-surface-muted"
          >
            Home
          </Link>
          <Link
            to={ROUTES.EXPLORE}
            className="rounded-pill px-3.5 py-2 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            Explore
          </Link>
          <Link
            to={ROUTES.PIN_NEW}
            className="rounded-pill px-3.5 py-2 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
          >
            Create
          </Link>
        </nav>

        {/* Pinterest-style pill search bar */}
        <div className="relative flex-1">
          <form onSubmit={handleSubmit} className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => window.setTimeout(() => setShowSuggestions(false), 160)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for bedroom ideas, walnut desk, recipes..."
              aria-label="Search Pins"
              className="h-11 w-full rounded-pill border border-transparent bg-surface-muted pl-11 pr-9 text-sm text-ink placeholder:text-muted transition-all focus:border-border focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ink/10"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-border/60 hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </form>

          {showSuggestions && suggestions.length > 0 ? (
            <div className="absolute left-0 right-0 top-12 z-40 rounded-2xl border border-border bg-surface p-2 shadow-modal">
              <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
                {query.trim() ? 'Suggestions' : 'Popular categories'}
              </p>
              {suggestions.map((item) => (
                <button
                  key={`${item.type}-${item.label}`}
                  type="button"
                  onMouseDown={() => {
                    setQuery(item.label);
                    setShowSuggestions(false);
                    navigate(`${ROUTES.SEARCH}?q=${encodeURIComponent(item.label)}`);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-ink hover:bg-surface-muted"
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Search className="h-3.5 w-3.5 shrink-0 text-muted" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="text-[11px] font-medium text-muted">{item.type}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link
            to={ROUTES.AI_PLANNER}
            title="AI Idea-to-Action Planner"
            className="hidden items-center gap-1.5 rounded-pill border border-border bg-surface px-3 py-2 text-xs font-semibold text-ink transition-colors hover:bg-surface-muted sm:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5 text-accent" />
            <span>AI Plan</span>
          </Link>

          <Link
            to={ROUTES.SAVED}
            title="Saved Pins"
            aria-label="Saved Pins"
            className="hidden h-10 w-10 items-center justify-center rounded-full text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink sm:inline-flex"
          >
            <Bookmark className="h-5 w-5" />
          </Link>

          {isConfigured && !user ? (
            <Link
              to={ROUTES.LOGIN}
              className="rounded-pill bg-accent px-4 py-2 text-xs font-bold text-white hover:bg-accent-hover"
            >
              Log in
            </Link>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowProfileMenu((prev) => !prev)}
                aria-label="Open profile menu"
                className="flex items-center gap-1.5 rounded-pill p-1 pr-2 transition-colors hover:bg-surface-muted"
              >
                <UserAvatar
                  src={activeUser?.avatar_url}
                  name={activeUser?.full_name}
                  username={activeUser?.username ?? user?.email}
                  sizeClass="h-8 w-8 text-xs"
                />
                <ChevronDown className="h-4 w-4 text-ink-secondary" />
              </button>

              {showProfileMenu ? (
                <div
                  onMouseLeave={() => setShowProfileMenu(false)}
                  className="absolute right-0 top-12 z-40 w-60 rounded-2xl border border-border bg-surface p-2 shadow-modal"
                >
                  <div className="border-b border-border px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-ink">
                      {activeUser?.full_name ?? activeUser?.username ?? user?.email}
                    </p>
                    <p className="truncate text-xs text-muted">
                      @{activeUser?.username ?? 'member'}
                    </p>
                    <span className="mt-1 inline-block rounded-pill bg-surface-muted px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                      {isAuthenticated ? 'Connected to Supabase' : 'Demo Preview Mode'}
                    </span>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {activeUser?.username ? (
                      <MenuLink
                        to={`/profile/${activeUser.username}`}
                        icon={<User className="h-4 w-4" />}
                        label="Your Profile"
                        onClick={() => setShowProfileMenu(false)}
                      />
                    ) : null}
                    <MenuLink
                      to={ROUTES.BOARDS}
                      icon={<Bookmark className="h-4 w-4" />}
                      label="Boards & Saved"
                      onClick={() => setShowProfileMenu(false)}
                    />
                    <MenuLink
                      to={ROUTES.AI_PLANNER}
                      icon={<Sparkles className="h-4 w-4 text-accent" />}
                      label="AI Action Planner"
                      onClick={() => setShowProfileMenu(false)}
                    />
                    <MenuLink
                      to={ROUTES.COMPARE}
                      icon={<GitCompare className="h-4 w-4" />}
                      label="Smart Pin Compare"
                      onClick={() => setShowProfileMenu(false)}
                    />
                    <MenuLink
                      to={ROUTES.SETTINGS}
                      icon={<Settings className="h-4 w-4" />}
                      label="Settings"
                      onClick={() => setShowProfileMenu(false)}
                    />
                    {isAuthenticated ? (
                      <button
                        type="button"
                        onClick={async () => {
                          setShowProfileMenu(false);
                          await signOut();
                          showToast('Signed out.', 'info');
                          navigate(ROUTES.LOGIN);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
                      >
                        <LogOut className="h-4 w-4 text-ink-secondary" />
                        <span>Sign out</span>
                      </button>
                    ) : (
                      <MenuLink
                        to={ROUTES.LANDING}
                        icon={<LogOut className="h-4 w-4" />}
                        label="Exit to Landing"
                        onClick={() => setShowProfileMenu(false)}
                      />
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function MenuLink({
  to,
  icon,
  label,
  onClick,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-muted"
    >
      <span className="text-ink-secondary">{icon}</span>
      <span>{label}</span>
    </Link>
  );
}
