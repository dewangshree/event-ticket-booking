import { ChevronDown, LogOut, Ticket } from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { User } from '@/lib/api/types';
import { useAuthStore } from '@/stores/auth-store';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

export function AccountMenu({ user }: { user: User }) {
  const signOut = useAuthStore((s) => s.signOut);
  const navigate = useNavigate();

  return (
    <DropdownMenu>
      {/* The accessible name starts with the visible name (WCAG 2.5.3), e.g. "Asha Verma, account menu". */}
      <DropdownMenuTrigger className="inline-flex h-10 items-center gap-2 rounded-md pr-2 pl-1 text-sm hover:bg-sunken data-[state=open]:bg-sunken">
        <span
          aria-hidden
          className="inline-flex size-8 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary-strong"
        >
          {initials(user.name)}
        </span>
        <span className="max-w-36 truncate font-medium max-md:sr-only">{user.name}</span>
        <span className="sr-only">, account menu</span>
        <ChevronDown aria-hidden className="size-4 text-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>
          <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
          <p className="truncate text-xs text-muted">{user.email}</p>
          {user.role === 'ADMIN' && (
            <p className="mt-1 text-eyebrow text-amber-text uppercase">Administrator</p>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void navigate('/bookings')}>
          <Ticket aria-hidden />
          My bookings
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => signOut('user')}>
          <LogOut aria-hidden />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
