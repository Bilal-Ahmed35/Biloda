import { forwardRef, type SelectHTMLAttributes } from 'react';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, id, className = '', children, ...props }, ref) => {
    const selectId = id ?? props.name;
    return (
      <div className="w-full space-y-1.5">
        {label ? (
          <label htmlFor={selectId} className="block text-xs font-semibold text-ink">
            {label}
          </label>
        ) : null}
        <select
          ref={ref}
          id={selectId}
          className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-ink transition-colors focus:outline-none focus:ring-2 ${
            error
              ? 'border-accent focus:border-accent focus:ring-accent/25'
              : 'border-border focus:border-ink focus:ring-ink/10'
          } ${className}`}
          {...props}
        >
          {children}
        </select>
        {error ? <p className="text-xs font-medium text-accent">{error}</p> : null}
      </div>
    );
  },
);

Select.displayName = 'Select';
