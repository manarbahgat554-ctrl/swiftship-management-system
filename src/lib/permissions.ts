import type { UserRole } from './types';

export const PERMISSIONS: Record<UserRole, string[]> = {
  admin: [
    '/',
    '/shipments',
    '/agents',
    '/tracking',
    '/users',
    '/reports',
    '/invoices',
    '/notifications',
  ],

  manager: [
    '/',
    '/shipments',
    '/agents',
    '/tracking',
    '/reports',
    '/notifications',
  ],

  data_entry: [
    '/',
    '/shipments',
  ],

  agent: [
    '/',
    '/tracking',
  ],

  customer_service: [
    '/',
    '/tracking',
    '/notifications',
  ],

  accountant: [
    '/',
    '/invoices',
    '/reports',
  ],
};

export function hasPermission(
  role: UserRole,
  path: string
) {
  return PERMISSIONS[role]?.includes(path);
}