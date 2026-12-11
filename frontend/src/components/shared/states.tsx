import { CloudOff, RotateCw, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { toApiError } from '@/lib/api/errors';
import { cn } from '@/lib/cn';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center rounded-lg border border-dashed border-line-strong px-6 py-14 text-center',
        className,
      )}
    >
      <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-sunken text-forest">
        <Icon aria-hidden className="size-5" />
      </span>
      <h2 className="text-heading text-ink">{title}</h2>
      {description && <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  retrying?: boolean;
  title?: string;
  className?: string;
}

/** Recoverable read failure with the backend's message and, where useful, a retry. */
export function ErrorState({ error, onRetry, retrying = false, title, className }: ErrorStateProps) {
  const apiError = toApiError(error);
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center rounded-lg border border-line bg-surface px-6 py-12 text-center',
        className,
      )}
    >
      <span className="mb-4 inline-flex size-12 items-center justify-center rounded-full bg-danger-soft text-danger">
        <CloudOff aria-hidden className="size-5" />
      </span>
      <h2 className="text-heading text-ink">{title ?? 'We could not load this'}</h2>
      <p className="mt-1.5 max-w-sm text-sm text-muted">{apiError.message}</p>
      {apiError.requestId && <p className="mt-2 text-xs text-muted">Reference: {apiError.requestId}</p>}
      {onRetry && (
        <Button variant="outline" className="mt-5" onClick={onRetry} loading={retrying}>
          {!retrying && <RotateCw aria-hidden />}
          Try again
        </Button>
      )}
    </div>
  );
}
