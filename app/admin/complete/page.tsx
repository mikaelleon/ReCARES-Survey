'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { AuthCardLoading, AuthPageShell } from '@/components/admin/AuthPageShell';
import { Button, Select, TextInput as Input } from '@/components/admin/ui';
import { ADMIN_ROLE_LABELS, ADMIN_ROLE_OPTIONS, pathForAccessState } from '@/lib/admin/access';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useAdminRouteGate } from '@/lib/auth/useAdminRouteGate';
import {
  checkAdminAccess,
  completeGoogleAdmin,
  goToAdminLogin,
  goToAdminPath,
  resendAdminVerification,
  signupErrorMessage,
  EmailVerificationRequiredError,
} from '@/lib/firebase/auth';

const REQUESTED_ROLE_OPTIONS = ADMIN_ROLE_OPTIONS.map((role) => ADMIN_ROLE_LABELS[role]);

/**
 * Access-code gate for a Google account that has no admins profile yet.
 * Creates a pending profile (not immediately active).
 */
export default function AdminCompletePage() {
  const { logout, reloadProfile } = useAuth();
  const { ready, user, allowRender, firestoreError } = useAdminRouteGate('signed-in-no-profile');
  const [requestedRole, setRequestedRole] = useState('Proponent');
  const [code, setCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [canResend, setCanResend] = useState(false);

  if (!ready || !allowRender || !user) {
    return (
      <AuthPageShell>
        <AuthCardLoading label="Checking your access" />
      </AuthPageShell>
    );
  }

  const handleLogout = () => {
    void logout().then(() => goToAdminLogin());
  };

  const handleCheckAccess = async () => {
    setChecking(true);
    setFormError(null);
    setCanResend(false);
    try {
      const state = await checkAdminAccess();
      // The route gate redirects once the reloaded profile grants anything.
      await reloadProfile();
      if (state === 'unauthenticated') {
        setFormError('No access found for this email yet. Ask a superadmin, or enter the access code below.');
      }
    } catch (error) {
      if (error instanceof EmailVerificationRequiredError) {
        setCanResend(true);
        setFormError(
          `Verify ${user.email} before your access can open. Open the link we emailed you, or resend it below, then check access again.`,
        );
      } else {
        const known = signupErrorMessage(error);
        setFormError(
          known === signupErrorMessage(null) ? 'Could not check your access. Try again.' : known,
        );
      }
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    setBusy(true);
    try {
      const result = await resendAdminVerification(user.email);
      setFormError(
        result === 'sent'
          ? `Verification link sent to ${user.email}. Open it, then check access again.`
          : 'Your email is verified. Check access again.',
      );
    } catch (error) {
      setFormError(signupErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || checking || firestoreError) return;
    if (!code.trim()) {
      setFormError('Enter the access code.');
      return;
    }
    setBusy(true);
    setFormError(null);
    try {
      const state = await completeGoogleAdmin({ requestedRole, accessCode: code });
      await reloadProfile();
      goToAdminPath(pathForAccessState(state));
    } catch (error) {
      setCanResend(error instanceof EmailVerificationRequiredError);
      setFormError(signupErrorMessage(error));
      setBusy(false);
    }
  };

  return (
    <AuthPageShell sessionEmail={user.email} onLogout={handleLogout}>
      <form className="auth-card auth-card--signup" data-auth="" onSubmit={handleSubmit} noValidate>
        <div className="auth-card__intro">
          <h1 className="auth-card__title">Finish access</h1>
          <p className="auth-card__lead">
            You are signed in. If you were invited or a superadmin already created your profile, check
            access again. Otherwise enter the access code to request approval.
          </p>
        </div>

        <p className="auth-card__meta">
          Signed in as <strong>{user.email}</strong>
          <br />
          Account ID, for a superadmin setting up your access:
          <br />
          <code className="auth-card__code">{user.uid}</code>
        </p>

        <Button
          variant="secondary"
          fullWidth
          onClick={handleCheckAccess}
          loading={checking}
          disabled={busy}
        >
          {checking ? 'Checking…' : 'Check access again'}
        </Button>

        <Select
          label="Requested role"
          options={REQUESTED_ROLE_OPTIONS}
          placeholder="Select a role"
          value={requestedRole}
          disabled={busy}
          onChange={(e) => setRequestedRole(e.target.value)}
          required
          helperText="Shown during approval. Does not grant access by itself."
        />
        <Input
          label="Access code"
          value={code}
          spellCheck={false}
          autoComplete="one-time-code"
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          required
          helperText="Case does not matter."
        />

        {formError ? (
          <p role="alert" className="auth-card__alert">
            {formError}
          </p>
        ) : null}

        {canResend ? (
          <button
            type="button"
            className="auth-card__link auth-card__link--button"
            disabled={busy}
            onClick={() => void handleResend()}
          >
            Resend verification email
          </button>
        ) : null}

        <div className="auth-card__actions">
          <Button
            type="submit"
            fullWidth
            loading={busy}
            disabled={checking || Boolean(firestoreError)}
          >
            {busy ? 'Requesting…' : 'Request approval'}
          </Button>
        </div>
      </form>

      <p className="auth-page__back">
        <Link href="/">Back to the resident site</Link>
      </p>
    </AuthPageShell>
  );
}
