import { Sparkles, Layers, GitCompare } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { APP_TAGLINE } from '@/lib/constants';
import { isSupabaseConfigured } from '@/lib/supabase';

export function SetupPlaceholderPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-border bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Logo showTagline />
          <span className="rounded-pill border border-border bg-surface-muted px-3 py-1 text-xs font-medium text-ink-secondary">
            Phase 2 Setup Complete
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-border bg-surface p-8 shadow-card sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">
            {APP_TAGLINE}
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            BILODA Workspace Initialized
          </h1>
          <p className="mt-3 text-base text-ink-secondary">
            React, Vite, TypeScript (strict), Tailwind CSS design tokens, React Router, ESLint,
            Prettier, Vitest, and the Supabase client are configured and ready for Phase 3 UI
            development.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-canvas p-4">
              <Layers className="h-5 w-5 text-accent" />
              <h2 className="mt-2 font-display text-sm font-bold">Visual Discovery</h2>
              <p className="mt-1 text-xs text-muted">
                Masonry Pin feed, Explore categories, Boards, and full-text search.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-canvas p-4">
              <Sparkles className="h-5 w-5 text-brand-sage" />
              <h2 className="mt-2 font-display text-sm font-bold">AI Idea-to-Action</h2>
              <p className="mt-1 text-xs text-muted">
                Turn saved Pins into budgets, checklists, timelines, and tracked tasks.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-canvas p-4">
              <GitCompare className="h-5 w-5 text-brand-amber" />
              <h2 className="mt-2 font-display text-sm font-bold">Smart Comparison</h2>
              <p className="mt-1 text-xs text-muted">
                Compare 2–4 Pins side-by-side with Gemini-powered priority recommendations.
              </p>
            </div>
          </div>

          <div className="mt-8 rounded-xl border border-border bg-surface-muted px-4 py-3 text-xs text-ink-secondary">
            Supabase Client Status:{' '}
            <span className="font-semibold text-ink">
              {isSupabaseConfigured
                ? 'Configured via environment variables'
                : 'Awaiting VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in .env'}
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
