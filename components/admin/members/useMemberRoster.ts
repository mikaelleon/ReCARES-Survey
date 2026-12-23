'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  subscribeAdminsByStatus,
  subscribeInvites,
  type AdminMemberRow,
  type InviteRow,
} from '@/lib/firebase/adminManage';

interface Roster {
  pending?: AdminMemberRow[];
  active?: AdminMemberRow[];
  removed?: AdminMemberRow[];
  invites?: InviteRow[];
}

const NO_MEMBERS: AdminMemberRow[] = [];

/**
 * Live roster. Writes show up on their own, so nothing re-fetches after an action.
 * `reload` only restarts listeners after a failure and keeps what is already on screen.
 */
export function useMemberRoster(enabled: boolean, includeInvites: boolean) {
  const [roster, setRoster] = useState<Roster>({});
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    setFailed(false);
    const fail = (error: unknown) => {
      console.warn('useMemberRoster: Firestore read failed', error);
      setFailed(true);
    };
    const stops: (() => void)[] = [];
    try {
      for (const status of ['pending', 'active', 'removed'] as const) {
        stops.push(
          subscribeAdminsByStatus(
            status,
            (rows) => setRoster((prev) => ({ ...prev, [status]: rows })),
            fail,
          ),
        );
      }
      // Only superadmins may list invites.
      if (includeInvites) {
        stops.push(subscribeInvites((invites) => setRoster((prev) => ({ ...prev, invites })), fail));
      }
    } catch (error) {
      fail(error);
    }
    return () => stops.forEach((stop) => stop());
  }, [enabled, includeInvites, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return {
    pending: roster.pending ?? NO_MEMBERS,
    active: roster.active ?? NO_MEMBERS,
    removed: roster.removed ?? NO_MEMBERS,
    invites: includeInvites ? (roster.invites ?? []).filter((row) => !row.used) : [],
    loaded: Boolean(
      roster.pending && roster.active && roster.removed && (!includeInvites || roster.invites),
    ),
    failed,
    reload,
  };
}
