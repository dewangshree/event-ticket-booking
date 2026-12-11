import { Link } from 'react-router';
import { cn } from '@/lib/cn';

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn('size-8 shrink-0', className)}>
      <rect width="32" height="32" rx="7" fill="#142d2a" />
      <path d="M9 9h4.2L16 18.6 18.8 9H23l-5 14h-4z" fill="#f6f5f0" />
      <circle cx="24" cy="23" r="2.2" fill="#d97735" />
    </svg>
  );
}

export function BrandLink({ to, inverse = false }: { to: string; inverse?: boolean }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5 rounded-md" aria-label="VenuePass home">
      <BrandMark />
      <span
        className={cn(
          'font-display text-lg font-extrabold tracking-tight',
          inverse ? 'text-ivory' : 'text-forest',
        )}
      >
        VenuePass
      </span>
    </Link>
  );
}
