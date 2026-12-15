import { forwardRef, type TextareaHTMLAttributes } from 'react';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, id, className = '', ...props }, ref) => {
    const textareaId = id ?? props.name;
    return (
      <div className="w-full space-y-1.5">
        {label ? (
          <label htmlFor={textareaId} className="block text-xs font-semibold text-ink">
            {label}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={textareaId}
          className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted transition-colors focus:outline-none focus:ring-2 ${
            error
              ? 'border-accent focus:border-accent focus:ring-accent/25'
              : 'border-border focus:border-ink focus:ring-ink/10'
          } ${className}`}
          {...props}
        />
        {error ? <p className="text-xs font-medium text-accent">{error}</p> : null}
      </div>
    );
  },
);

Textarea.displayName = 'Textarea';
