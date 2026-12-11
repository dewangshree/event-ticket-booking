import { CalendarPlus, LayoutList, Search, Ticket, type LucideIcon } from 'lucide-react';
import type { Role } from '@/lib/api/types';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const customerItems: NavItem[] = [
  { to: '/', label: 'Discover', icon: Search, end: true },
  { to: '/bookings', label: 'My bookings', icon: Ticket },
];

const adminItems: NavItem[] = [
  { to: '/admin/events', label: 'Manage events', icon: LayoutList, end: true },
  { to: '/admin/events/new', label: 'New event', icon: CalendarPlus },
];

/**
 * The backend lets any signed-in user browse and book, so admins keep the customer views and
 * gain the management ones.
 */
export function navigationFor(role: Role): NavItem[] {
  return role === 'ADMIN' ? [...adminItems, ...customerItems] : customerItems;
}
