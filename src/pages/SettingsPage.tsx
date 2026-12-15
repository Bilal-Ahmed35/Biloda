import { Link, useNavigate } from 'react-router-dom';
import { Shield, User, Sparkles, Database, LogOut } from 'lucide-react';
import { ROUTES } from '@/lib/constants';
import { useAuth } from '@/hooks/useAuth';
import { useDemoState } from '@/context/DemoStateContext';
import { useToast } from '@/hooks/useToast';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export function SettingsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, profile, isConfigured, signOut } = useAuth();
  const { currentUser: demoUser } = useDemoState();

  const activeUsername = isConfigured ? (profile?.username ?? user?.email ?? 'member') : demoUser.username;

  return (
    <AppShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink">Settings</h1>
          <p className="mt-1 text-sm text-muted">
            Manage your BILODA profile, security, and platform preferences.
          </p>
        </div>

        <div className="divide-y divide-border rounded-3xl border border-border bg-surface shadow-card">
          <div className="flex items-center justify-between gap-4 p-6">
            <div className="flex items-center gap-3">
              <User className="h-5 w-5 text-ink-secondary" />
              <div>
                <h2 className="font-display text-sm font-bold text-ink">Public Profile</h2>
                <p className="text-xs text-muted">
                  Signed in as @{activeUsername}
                  {!isConfigured ? ' (Demo Preview)' : ''}
                </p>
              </div>
            </div>
            <Link to={ROUTES.EDIT_PROFILE}>
              <Button variant="secondary" size="sm">
                Edit Profile
              </Button>
            </Link>
          </div>

          <div className="flex items-center justify-between gap-4 p-6">
            <div className="flex items-center gap-3">
              <Shield className="h-5 w-5 text-ink-secondary" />
              <div>
                <h2 className="font-display text-sm font-bold text-ink">
                  Authentication &amp; Security
                </h2>
                <p className="text-xs text-muted">
                  {user
                    ? `Authenticated as ${user.email}`
                    : 'Supabase Auth & Row Level Security enabled'}
                </p>
              </div>
            </div>
            {user ? (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<LogOut className="h-3.5 w-3.5" />}
                onClick={async () => {
                  await signOut();
                  showToast('Signed out.', 'info');
                  navigate(ROUTES.LOGIN);
                }}
              >
                Sign out
              </Button>
            ) : (
              <Badge variant="sage">Active</Badge>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 p-6">
            <div className="flex items-center gap-3">
              <Database className="h-5 w-5 text-ink-secondary" />
              <div>
                <h2 className="font-display text-sm font-bold text-ink">
                  Supabase Environment
                </h2>
                <p className="text-xs text-muted">
                  {isConfigured
                    ? 'Connected to live PostgreSQL, Auth & Storage'
                    : 'Awaiting VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in .env'}
                </p>
              </div>
            </div>
            <Badge variant={isConfigured ? 'sage' : 'amber'}>
              {isConfigured ? 'Connected' : 'Pending'}
            </Badge>
          </div>

          <div className="flex items-center justify-between gap-4 p-6">
            <div className="flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-accent" />
              <div>
                <h2 className="font-display text-sm font-bold text-ink">
                  Gemini AI Edge Functions
                </h2>
                <p className="text-xs text-muted">
                  Server-side AI planning and comparison connect in Phases 6–7.
                </p>
              </div>
            </div>
            <Badge variant="neutral">Phases 6–7</Badge>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
