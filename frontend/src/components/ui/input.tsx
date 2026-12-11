import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export const inputClassName =
  'h-10 w-full min-w-0 rounded-md border border-line-strong bg-surface px-3 text-[0.9375rem] text-ink transition-colors placeholder:text-muted hover:border-subtle focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary/30 disabled:cursor-not-allowed disabled:bg-sunken disabled:opacity-70 aria-invalid:border-danger aria-invalid:focus-visible:outline-danger/30';

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return <input type={type} className={cn(inputClassName, className)} {...props} />;
}
