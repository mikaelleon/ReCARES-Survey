'use client';

import { useEffect, useState } from 'react';
import { ConfirmDeleteModal } from '@/components/admin/ConfirmDeleteModal';
import { Button, DelayedLoading } from '@/components/admin/ui';
import { SkelLine } from '@/components/ui/Skeleton';
import {
  generateSignupAccessCode,
  getSignupAccessCode,
  normalizeAccessCode,
} from '@/lib/firebase/accessCode';
import { MembersDrawer } from './MembersDrawer';

export function AccessCodeDrawer({
  open,
  uid,
  onClose,
}: {
  open: boolean;
  uid: string;
  onClose: () => void;
}) {
  const [code, setCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Re-read on every open: another superadmin may have rotated it. The last value stays up.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setNote(null);
    setError(null);
    getSignupAccessCode()
      .then((live) => {
        if (cancelled) return;
        setCode(live ? normalizeAccessCode(live) : null);
        setLoadFailed(false);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoadFailed(true);
        setError('Could not load the access code.');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, attempt]);

  const generate = async () => {
    setConfirming(false);
    setNote(null);
    setError(null);
    if (!navigator.onLine) {
      setError('You’re offline. Reconnect to change the code.');
      return;
    }
    setBusy(true);
    try {
      const next = await generateSignupAccessCode(uid);
      setCode(next);
      setLoadFailed(false);
      try {
        await navigator.clipboard.writeText(next);
        setNote('New access code generated and copied.');
      } catch {
        setNote('New access code generated. Use Copy code if you need it on the clipboard.');
      }
    } catch (caught) {
      setError(
        caught instanceof Error && caught.message
          ? caught.message
          : 'Could not generate access code.',
      );
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!code) return;
    setError(null);
    try {
      await navigator.clipboard.writeText(code);
      setNote('Access code copied.');
    } catch {
      setError('Could not copy access code. Select the code and copy it manually.');
    }
  };

  return (
    <>
      <MembersDrawer
        open={open}
        title="Signup access code"
        subtitle="Superadmin only"
        onClose={onClose}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button size="sm" loading={busy} disabled={loading} onClick={() => setConfirming(true)}>
              Generate new code
            </Button>
          </>
        }
      >
        <p className="admin-member-modal__lead">
          Shared with new proponents and advisers at signup. Only superadmins can view or rotate it.
          Codes are case-insensitive.
        </p>
        <DelayedLoading
          loading={loading}
          label="Loading access code"
          skeleton={<SkelLine size="lg" style={{ height: 40 }} />}
          onRetry={() => setAttempt((n) => n + 1)}
        >
          <div className="access-code-box">
            <code className="access-code-box__value">{code || (loadFailed ? 'Not loaded' : 'No code set yet')}</code>
            {!code && loadFailed ? (
              <Button variant="secondary" size="sm" onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </Button>
            ) : (
              <Button variant="secondary" size="sm" disabled={!code} onClick={() => void copy()}>
                Copy code
              </Button>
            )}
          </div>
        </DelayedLoading>
        {error ? (
          <p className="na-error" role="alert">
            {error}
          </p>
        ) : null}
        {note ? (
          <p role="status" className="mem-note">
            {note}
          </p>
        ) : null}
      </MembersDrawer>
      <ConfirmDeleteModal
        open={confirming}
        title="Generate a new access code?"
        body="The previous code stops working immediately."
        confirmLabel="Generate new code"
        onCancel={() => setConfirming(false)}
        onConfirm={() => void generate()}
      />
    </>
  );
}
