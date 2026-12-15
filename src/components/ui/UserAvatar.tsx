interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  username?: string;
  sizeClass?: string;
  className?: string;
}

export function UserAvatar({
  src,
  name,
  username,
  sizeClass = 'h-8 w-8 text-xs',
  className = '',
}: UserAvatarProps) {
  const label = name || username || 'B';
  const initials = label.trim().charAt(0).toUpperCase();

  if (src) {
    return (
      <img
        src={src}
        alt={label}
        className={`${sizeClass} rounded-full object-cover ring-1 ring-border ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={label}
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full bg-ink font-display font-bold text-white ring-1 ring-border ${className}`}
    >
      {initials}
    </span>
  );
}
