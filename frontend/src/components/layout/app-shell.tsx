import { Menu } from 'lucide-react';
import { Suspense, useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/stores/auth-store';
import { AccountMenu } from './account-menu';
import { BrandLink } from './brand';
import { navigationFor, type NavItem } from './navigation';
import { PageFallback } from './page-fallback';

function NavItems({
  items,
  onNavigate,
  vertical = false,
}: {
  items: NavItem[];
  onNavigate?: () => void;
  vertical?: boolean;
}) {
  return (
    <ul className={cn('flex gap-1', vertical && 'flex-col')}>
      {items.map(({ to, label, icon: Icon, end }) => (
        <li key={to}>
          <NavLink
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'relative inline-flex h-10 w-full items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors',
                isActive ? 'bg-forest text-ivory' : 'text-muted hover:bg-sunken hover:text-ink',
              )
            }
          >
            <Icon aria-hidden className="size-4" />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

/** Signed-in layout: header with role-aware navigation, account menu and mobile menu. */
export function AppShell() {
  const user = useAuthStore((s) => s.user);
  const [mobileOpen, setMobileOpen] = useState(false);
  if (!user) return null; // SessionGate guarantees a user here; this only narrows the type.
  const items = navigationFor(user.role);
  const home = user.role === 'ADMIN' ? '/admin/events' : '/';

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-forest px-3 py-2 text-ivory focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-ivory/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-(--container-page) items-center gap-6 px-4 sm:px-6">
          <BrandLink to={home} />
          <nav aria-label="Main" className="hidden lg:block">
            <NavItems items={items} />
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <AccountMenu user={user} />
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu">
                  <Menu aria-hidden className="size-5!" />
                </Button>
              </SheetTrigger>
              <SheetContent>
                <div className="border-b border-line px-5 py-4">
                  <SheetTitle className="font-display text-heading">Menu</SheetTitle>
                  <SheetDescription className="text-sm text-muted">Signed in as {user.name}</SheetDescription>
                </div>
                <nav aria-label="Mobile" className="p-3">
                  <NavItems items={items} vertical onNavigate={() => setMobileOpen(false)} />
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-(--container-page) flex-col gap-1 px-4 py-6 text-xs text-muted sm:flex-row sm:justify-between sm:px-6">
          <span>VenuePass · Event ticket booking</span>
          <span>Prices in Indian rupees. Times shown in your local time zone.</span>
        </div>
      </footer>
    </div>
  );
}
