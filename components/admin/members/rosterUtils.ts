import { isAssignableRole, type AdminPermissions, type AdminRole } from '@/lib/admin/access';
import type { AdminMemberRow, InviteRow } from '@/lib/firebase/adminManage';

export type RoleFilter = 'all' | AdminRole;
export type MemberSort = 'name_asc' | 'joined_desc' | 'joined_asc';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function matchesQuery(name: string | undefined, email: string, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (name || '').toLowerCase().includes(q) || email.toLowerCase().includes(q);
}

/** Signup stores the UI label ("Proponent"), older profiles the role id. */
export function requestedToRole(requestedRole?: string): AdminRole | null {
  const raw = requestedRole?.trim().toLowerCase();
  if (raw === 'proponent') return 'admin';
  if (raw === 'advisor') return 'adviser';
  return raw && isAssignableRole(raw) ? raw : null;
}

export function roleForFilter(row: AdminMemberRow): AdminRole | null {
  if (row.role && isAssignableRole(row.role)) return row.role;
  return requestedToRole(row.requestedRole);
}

function timestampMs(
  value: { toMillis?: () => number; toDate?: () => Date } | null | undefined,
): number {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value.toDate === 'function') return value.toDate().getTime();
  return 0;
}

export function sortMembers(rows: AdminMemberRow[], sortBy: MemberSort): AdminMemberRow[] {
  return [...rows].sort((a, b) => {
    if (sortBy === 'name_asc') {
      return (a.fullName || a.email).localeCompare(b.fullName || b.email);
    }
    const aT = timestampMs(a.createdAt ?? a.approvedAt);
    const bT = timestampMs(b.createdAt ?? b.approvedAt);
    return sortBy === 'joined_desc' ? bT - aT : aT - bT;
  });
}

export function sortInvites(rows: InviteRow[], sortBy: MemberSort): InviteRow[] {
  return [...rows].sort((a, b) => {
    if (sortBy === 'name_asc') return a.email.localeCompare(b.email);
    const aT = timestampMs(a.createdAt);
    const bT = timestampMs(b.createdAt);
    return sortBy === 'joined_desc' ? bT - aT : aT - bT;
  });
}

/** Sign-in switches are on unless explicitly false, so a member with none set keeps everything. */
export function signInOn(permissions: AdminPermissions, key: string): boolean {
  return permissions[key] !== false;
}

/** Turning off both methods would lock the person out, so the form refuses it. */
export function noSignInMethod(permissions: AdminPermissions): boolean {
  return !signInOn(permissions, 'signInPassword') && !signInOn(permissions, 'signInGoogle');
}

export function formatRemovedAt(value: AdminMemberRow['removedAt']): string {
  if (!value || typeof value.toDate !== 'function') return '—';
  try {
    return value.toDate().toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '—';
  }
}
