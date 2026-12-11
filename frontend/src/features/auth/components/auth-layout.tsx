import { CalendarCheck2, RotateCcw, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { BrandLink } from '@/components/layout/brand';

const FACTS = [
  { icon: CalendarCheck2, text: 'Concerts, conferences, sports, theatre and comedy, with live seat counts.' },
  { icon: ShieldCheck, text: 'Your seats are confirmed only once the booking is recorded. No overselling.' },
  { icon: RotateCcw, text: 'Changed plans? Cancel before the event starts and the seats are released.' },
];

interface AuthLayoutProps {
  title: string;
  description: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}

/** Split layout for sign-in and sign-up: product context on the left, the form on the right. */
export function AuthLayout({ title, description, children, footer }: AuthLayoutProps) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-forest px-12 py-10 text-ivory lg:flex lg:flex-col">
        <BrandLink to="/login" inverse />
        <div className="mt-auto max-w-md">
          <p className="text-eyebrow text-amber uppercase">Tickets, without the queue</p>
          <p className="mt-4 font-display text-[2.5rem] leading-[1.08] font-bold tracking-tight">
            Find the night worth leaving the house for.
          </p>
          <ul className="mt-10 space-y-5">
            {FACTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-3 text-sm text-ivory/80">
                <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-amber" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        {/* Ticket-stub perforation, the one decorative motif used across VenuePass. */}
        <div
          aria-hidden
          className="absolute top-0 right-0 h-full w-3 bg-[radial-gradient(circle_at_100%_50%,var(--color-ivory)_5px,transparent_5.5px)] bg-size-[12px_22px]"
        />
      </aside>
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <div className="lg:hidden">
          <BrandLink to="/login" />
        </div>
        <div className="mx-auto my-auto w-full max-w-(--container-form) py-10">
          <h1 className="text-title">{title}</h1>
          <p className="mt-2 text-muted">{description}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-sm text-muted">{footer}</p>
        </div>
      </main>
    </div>
  );
}
