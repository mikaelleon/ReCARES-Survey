'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  addInterviewNote,
  confirmWrite,
  deleteInterviewInvite,
  updateInterviewContactStatus,
  watchInterviewInvites,
  type InterviewInviteRow,
} from '@/lib/firebase/interviewManage';
import { messageForFirestoreWriteError } from '@/lib/firebase/writeErrors';

const NOTE_MS = 6000;
const QUEUED =
  'Not confirmed by the server yet. The change is waiting on this device and will send when the connection returns.';

function failure(err: unknown): string {
  return messageForFirestoreWriteError(err, 'That action failed. Check your connection and permissions.', {
    resourceHint: 'interviewInterest',
  });
}

/**
 * Live interviewInterest rows + mutations for the KPIs, calendar and board.
 */
export function useInterviewInvites() {
  const [rows, setRows] = useState<InterviewInviteRow[]>([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    setLoadError(null);
    const fail = () => setLoadError('Could not load interview invites from Firestore.');
    try {
      return watchInterviewInvites((next) => {
        setRows(next);
        setReady(true);
      }, fail);
    } catch {
      fail();
      return undefined;
    }
  }, [attempt]);

  /** Restarts the listener. Rows already on screen stay there. */
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  // Success messages clear themselves; a queued warning stays until the next action.
  useEffect(() => {
    if (!note || note === QUEUED) return;
    const timer = window.setTimeout(() => setNote(null), NOTE_MS);
    return () => window.clearTimeout(timer);
  }, [note]);

  const setBusy = useCallback((id: string, on: boolean) => {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  /** False only when nothing was written; a queued write counts as accepted. */
  const run = useCallback(
    async (id: string, action: () => Promise<void>, success: string): Promise<boolean> => {
      setBusy(id, true);
      setError(null);
      setNote(null);
      try {
        const outcome = await confirmWrite(action, (late) => setError(failure(late)));
        setNote(outcome === 'saved' ? success : QUEUED);
        return true;
      } catch (err) {
        setError(failure(err));
        return false;
      } finally {
        setBusy(id, false);
      }
    },
    [setBusy],
  );

  const markContacted = useCallback(
    (id: string, email: string) =>
      run(
        id,
        () => updateInterviewContactStatus(id, 'pending_confirmation'),
        `Marked ${email} as contacted.`,
      ),
    [run],
  );

  const confirm = useCallback(
    (id: string, email: string) =>
      run(id, () => updateInterviewContactStatus(id, 'confirmed'), `Confirmed interview for ${email}.`),
    [run],
  );

  const remove = useCallback(
    (id: string, email: string) =>
      run(id, () => deleteInterviewInvite(id), `Permanently deleted interview invite for ${email}.`),
    [run],
  );

  /**
   * Delete many invites at once. Each delete is independent, so one failure never stops the
   * rest. Resolves with the ids that could not be deleted.
   */
  const removeMany = useCallback(async (ids: string[]): Promise<string[]> => {
    setError(null);
    setNote(null);
    const results = await Promise.allSettled(
      ids.map((id) => confirmWrite(() => deleteInterviewInvite(id), (late) => setError(failure(late)))),
    );
    const failedIds: string[] = [];
    let done = 0;
    let queued = 0;
    let reason: unknown = null;
    results.forEach((result, i) => {
      if (result.status === 'rejected') {
        failedIds.push(ids[i]!);
        reason = result.reason;
      } else if (result.value === 'queued') queued += 1;
      else done += 1;
    });
    if (failedIds.length > 0) {
      setError(`${failedIds.length} of ${ids.length} could not be deleted. ${failure(reason)}`);
    }
    if (queued > 0) setNote(QUEUED);
    else if (done > 0) {
      setNote(`Permanently deleted ${done} interview ${done === 1 ? 'invite' : 'invites'}.`);
    }
    return failedIds;
  }, []);

  const addNote = useCallback(
    (id: string, text: string, byUid: string, byName: string) =>
      run(id, () => addInterviewNote(id, { text, byUid, byName }), 'Note saved.'),
    [run],
  );

  return {
    rows,
    ready,
    loadError,
    reload,
    error,
    note,
    busyIds,
    markContacted,
    confirm,
    remove,
    removeMany,
    addNote,
  };
}
