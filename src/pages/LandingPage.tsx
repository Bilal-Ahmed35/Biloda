import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, GitCompare, BookmarkCheck } from 'lucide-react';
import { APP_TAGLINE, ROUTES } from '@/lib/constants';
import { DEMO_PINS } from '@/data/demoData';
import { Logo } from '@/components/layout/Logo';
import { Footer } from '@/components/layout/Footer';
import { Button } from '@/components/ui/Button';

export function LandingPage() {
  const previewPins = DEMO_PINS.slice(0, 6);

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-border/80 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo to={ROUTES.LANDING} showTagline />
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to={ROUTES.EXPLORE}
              className="hidden rounded-pill px-4 py-2 text-sm font-semibold text-ink-secondary hover:bg-surface-muted hover:text-ink sm:inline-block"
            >
              Explore
            </Link>
            <Link to={ROUTES.LOGIN}>
              <Button variant="secondary" size="sm">
                Log in
              </Button>
            </Link>
            <Link to={ROUTES.SIGNUP}>
              <Button size="sm">Sign up</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-surface px-3.5 py-1 text-xs font-semibold text-ink-secondary shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Visual Discovery & Smart Planning
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl">
              {APP_TAGLINE}
              <span className="block font-serif font-semibold italic text-accent">
                Turn inspiration into reality.
              </span>
            </h1>
            <p className="mt-4 text-base leading-relaxed text-ink-secondary">
              Save visual ideas into curated Boards, compare design options side by side, and
              transform your favorite Pins into actionable materials, budgets, and step-by-step
              project timelines.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to={ROUTES.HOME}>
                <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Browse Home Feed
                </Button>
              </Link>
              <Link to={ROUTES.EXPLORE}>
                <Button variant="secondary" size="lg">
                  Explore Categories
                </Button>
              </Link>
            </div>
            <p className="mt-4 text-xs text-muted">
              Currently displaying curated demo inspiration. Live Supabase auth & Gemini AI
              connect in Phases 4–7.
            </p>
          </div>

          {/* Masonry Collage Preview */}
          <div className="lg:col-span-7">
            <div className="columns-2 gap-3 sm:columns-3">
              {previewPins.map((pin) => (
                <Link
                  key={pin.id}
                  to={`/pin/${pin.id}`}
                  className="group mb-3 block break-inside-avoid overflow-hidden rounded-2xl bg-surface-muted shadow-card"
                >
                  <img
                    src={pin.image_url}
                    alt={pin.title}
                    className={`w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                      pin.aspect_class ?? 'aspect-[3/4]'
                    }`}
                  />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Innovative Features Showcase */}
      <section className="border-t border-border bg-surface py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Built for creators who actually build.
            </h2>
            <p className="mt-2 text-sm text-ink-secondary">
              Familiar Pinterest-style discovery paired with two original planning tools.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-3xl border border-border bg-canvas p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <BookmarkCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold">Masonry Discovery & Boards</h3>
              <p className="mt-2 text-sm text-ink-secondary">
                Browse an endless masonry grid, save Pins to public or private Boards, and follow
                creators you admire.
              </p>
            </div>

            <div className="rounded-3xl border border-border bg-canvas p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-brand-sage">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold">AI Idea-to-Action Planner</h3>
              <p className="mt-2 text-sm text-ink-secondary">
                Select saved Pins from any Board to generate materials, shopping checklists,
                approximate budgets, and week-by-week timelines.
              </p>
            </div>

            <div className="rounded-3xl border border-border bg-canvas p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-brand-amber">
                <GitCompare className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold">Smart Pin Comparison</h3>
              <p className="mt-2 text-sm text-ink-secondary">
                Compare 2 to 4 Pins side-by-side across cost, practicality, and style to pick the
                best option with confidence.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
