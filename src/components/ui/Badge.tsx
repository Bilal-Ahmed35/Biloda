import type { ReactNode } from 'react';

type BadgeVariant = 'neutral' | 'accent' | 'sage' | 'amber';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-muted text-ink-secondary border-border',
  accent: 'bg-accent-soft text-accent border-accent/20',
  sage: 'bg-emerald-50 text-brand-sage border-emerald-200',
  amber: 'bg-amber-50 text-brand-amber border-amber-200',
};

export function Badge({ children, variant = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-pill border px-2.5 py-0.5 text-xs font-semibold ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
