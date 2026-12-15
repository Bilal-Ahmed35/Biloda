import { Link } from 'react-router-dom';
import { GitCompare } from 'lucide-react';
import { ROUTES } from '@/lib/constants';
import { AppShell } from '@/components/layout/AppShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { Button } from '@/components/ui/Button';

export function SavedComparisonsPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-ink">
              Saved Comparisons
            </h1>
            <p className="mt-1 text-sm text-muted">
              Revisit your saved side-by-side Pin comparisons and AI recommendations.
            </p>
          </div>
          <Link to={ROUTES.COMPARE}>
            <Button size="sm" leftIcon={<GitCompare className="h-4 w-4" />}>
              New Comparison
            </Button>
          </Link>
        </div>

        <EmptyState
          icon={<GitCompare className="h-6 w-6" />}
          title="No saved comparisons yet"
          description="Saved comparisons will persist to PostgreSQL once Phase 7 (Smart Pin Comparison backend) is connected."
          action={
            <Link to={ROUTES.COMPARE}>
              <Button>Compare Pins</Button>
            </Link>
          }
        />
      </div>
    </AppShell>
  );
}
