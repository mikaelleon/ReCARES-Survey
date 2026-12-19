'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { AuthPageShell } from '@/components/admin/AuthPageShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PageLoader } from '@/components/ui/PageLoader';
import { getAdminAccessState } from '@/lib/admin/access';
import { useAuth } from '@/lib/auth/AuthProvider';
import {
  goToAdminPath,
  loginErrorMessage,
  loginWithEmail,
  addPasswordWithGoogle,
  loginWithGoogle,
  resendAdminVerification,
  resolveAdminProfile,
  EmailVerificationRequiredError,
  sendAdminPasswordReset,
} from '@/lib/firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase/config';

function routeForAccess(state: ReturnType<typeof getAdminAccessState>): void {
  if (state === 'active') {
    goToAdminPath('/admin/dashboard');
    return;
  }
  if (state === 'pending') {
    goToAdminPath('/admin/pending');
    return;
  }
  if (state === 'removed') {
    goToAdminPath('/admin/removed');
    return;
  }
  goToAdminPath('/admin/complete');
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.71H.96v2.33A9 9 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.97 10.71A5.41 5.41 0 0 1 3.69 9c0-.59.1-1.17.26-1.71V4.96H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.04l3.01-2.33z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96L3.97 7.3C4.68 5.16 6.66 3.58 9 3.58z"
      />
    </svg>
  );
}

export default function AdminLoginPage() {
  const { user, ready, reloadProfile } = useAuth();
  const formRef = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [resetNote, setResetNote] = useState<string | null>(null);
  /** True after a failed email sign-in: the account may be Google-only. */
  const [canAddPassword, setCanAddPassword] = useState(false);
  /** Set when sign-in is waiting on the emailed verification link. */
  const [canResend, setCanResend] = useState(false);
  const [busy, setBusy] = useState(false);
  const [method, setMethod] = useState<'email' | 'google' | null>(null);

  /* A phone's keyboard would cover the form on arrival, so only a mouse or trackpad gets focus. */
  useEffect(() => {
    if (!ready || user || !window.matchMedia('(hover: hover)').matches) return;
    document.getElementById('login-email')?.focus();
  }, [ready, user]);

  useEffect(() => {
    if (!ready || !user) return;
    routeForAccess(user.accessState);
  }, [ready, user]);

  const focusFirstInvalid = () => {
    requestAnimationFrame(() => {
      formRef.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
    });
  };

  const finishLogin = async () => {
    await reloadProfile();
    const authUser = getFirebaseAuth()?.currentUser;
    if (!authUser) {
      goToAdminPath('/admin/login');
      return;
    }
    const profile = await resolveAdminProfile(authUser.uid, authUser.email ?? '');
    routeForAccess(getAdminAccessState(profile));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = email.trim();
    const nextEmailError = !trimmed
      ? 'Email is required.'
      : !isValidEmail(trimmed)
        ? 'Enter a valid email address.'
        : null;
    const nextPasswordError = !password ? 'Password is required.' : null;
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    if (nextEmailError || nextPasswordError) {
      setFormError(null);
      focusFirstInvalid();
      return;
    }
    setBusy(true);
    setMethod('email');
    setFormError(null);
    setResetNote(null);
    setCanResend(false);
    try {
      await loginWithEmail(trimmed, password);
      await finishLogin();
    } catch (error) {
      const unverified = error instanceof EmailVerificationRequiredError;
      setFormError(loginErrorMessage(error));
      setCanResend(unverified);
      setCanAddPassword(!unverified);
      setBusy(false);
      setMethod(null);
    }
  };

  /** Google-only account: prove it is yours with Google, then keep the typed password for next time. */
  const handleAddPassword = async () => {
    const trimmed = email.trim();
    if (!trimmed || !isValidEmail(trimmed) || !password) {
      handleSubmitValidation();
      return;
    }
    setBusy(true);
    setMethod('google');
    setFormError(null);
    setResetNote(null);
    try {
      const result = await addPasswordWithGoogle(trimmed, password);
      await reloadProfile();
      routeForAccess(result === 'needs-access-code' || result === 'unauthenticated' ? 'unauthenticated' : result);
    } catch (error) {
      setFormError(loginErrorMessage(error));
      setBusy(false);
      setMethod(null);
    }
  };

  const handleSubmitValidation = () => {
    const trimmed = email.trim();
    setEmailError(!trimmed ? 'Email is required.' : !isValidEmail(trimmed) ? 'Enter a valid email address.' : null);
    setPasswordError(!password ? 'Password is required.' : null);
    focusFirstInvalid();
  };

  const handleResend = async () => {
    setBusy(true);
    setResetNote(null);
    try {
      const result = await resendAdminVerification(email, password);
      setFormError(null);
      setCanResend(false);
      setResetNote(
        result === 'sent'
          ? `Verification link sent to ${email.trim()}. Open it, then log in.`
          : 'Your email is verified. Log in to continue.',
      );
    } catch (error) {
      setFormError(loginErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    const trimmed = email.trim();
    if (!trimmed || !isValidEmail(trimmed)) {
      setEmailError(trimmed ? 'Enter a valid email address.' : 'Enter your email to reset your password.');
      setFormError(null);
      setResetNote(null);
      focusFirstInvalid();
      return;
    }
    setBusy(true);
    setFormError(null);
    setResetNote(null);
    try {
      await sendAdminPasswordReset(trimmed);
      // Same words whether or not an account exists.
      setResetNote(`If ${trimmed} has an account, a reset link is on its way. Check your spam folder too.`);
    } catch (error) {
      setFormError(loginErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setMethod('google');
    setFormError(null);
    try {
      const result = await loginWithGoogle();
      await reloadProfile();
      routeForAccess(result === 'needs-access-code' || result === 'unauthenticated' ? 'unauthenticated' : result);
    } catch (error) {
      setFormError(
        `${loginErrorMessage(error)} If you use Brave, turn Shields down for this site so Firestore can load.`,
      );
      setBusy(false);
      setMethod(null);
    }
  };

  if (!ready || user) {
    return <PageLoader label={user ? 'Opening your workspace…' : 'Checking your session…'} />;
  }

  return (
    <AuthPageShell>
      <form ref={formRef} className="auth-card" data-auth="" onSubmit={handleSubmit} noValidate>
        <div className="auth-card__intro">
          <h1 className="auth-card__title">Log in</h1>
          <p className="auth-card__lead">
            Use your institutional email. Access follows your approved role.
          </p>
        </div>

        <Input
          id="login-email"
          name="email"
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="username"
          placeholder="name@ub.edu.ph"
          value={email}
          disabled={busy}
          onChange={(e) => {
            setEmail(e.target.value);
            if (emailError) setEmailError(null);
          }}
          required
          error={emailError}
        />
        <Input
          id="login-password"
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          disabled={busy}
          onChange={(e) => {
            setPassword(e.target.value);
            if (passwordError) setPasswordError(null);
          }}
          required
          error={passwordError}
        />

        <button
          type="button"
          className="auth-card__link auth-card__link--button"
          disabled={busy}
          onClick={() => void handleReset()}
        >
          Forgot password?
        </button>

        {formError ? (
          <p role="alert" className="auth-card__alert">
            {formError}
          </p>
        ) : null}
        {resetNote ? (
          <p role="status" className="auth-card__alert">
            {resetNote}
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
        {canAddPassword && formError ? (
          <button
            type="button"
            className="auth-card__link auth-card__link--button"
            disabled={busy}
            onClick={() => void handleAddPassword()}
          >
            Use this password with my Google account
          </button>
        ) : null}

        <div className="auth-card__actions">
          <Button
            variant="primary"
            onDark
            type="submit"
            fullWidth
            loading={busy && method === 'email'}
            disabled={busy}
          >
            {busy && method === 'email' ? 'Signing in…' : 'Log in'}
          </Button>
          <div className="auth-card__split" role="separator">
            <span>or</span>
          </div>
          <Button
            variant="secondary"
            onDark
            type="button"
            fullWidth
            icon={<GoogleMark />}
            onClick={handleGoogle}
            loading={busy && method === 'google'}
            disabled={busy}
          >
            {busy && method === 'google' ? 'Continuing…' : 'Continue with Google'}
          </Button>
        </div>

        <p className="auth-card__footer">
          New to the team?{' '}
          <Link href="/admin/signup/" className="auth-card__link">
            Create an account
          </Link>
        </p>
      </form>

      <p className="auth-page__back">
        <Link href="/">Back to the resident site</Link>
      </p>
    </AuthPageShell>
  );
}
