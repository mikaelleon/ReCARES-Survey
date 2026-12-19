'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { AuthPageShell } from '@/components/admin/AuthPageShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ADMIN_ROLE_LABELS, ADMIN_ROLE_OPTIONS } from '@/lib/admin/access';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useQueryParam } from '@/lib/navigation/useQueryParam';
import {
  registerAdmin,
  registerAdminFromInvite,
  resendAdminVerification,
  signupErrorMessage,
  EmailVerificationRequiredError,
} from '@/lib/firebase/auth';

const REQUESTED_ROLE_OPTIONS = ADMIN_ROLE_OPTIONS.map((role) => ADMIN_ROLE_LABELS[role]);

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function AdminSignupPage() {
  const router = useRouter();
  const inviteId = useQueryParam('invite')?.trim() || '';
  const { reloadProfile } = useAuth();
  const formRef = useRef<HTMLFormElement>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [requestedRole, setRequestedRole] = useState('Proponent');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [password2Error, setPassword2Error] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** Set once the account exists and only needs its email verified. */
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);
  const [verifyNote, setVerifyNote] = useState<string | null>(null);

  useEffect(() => {
    if (window.matchMedia('(hover: hover)').matches) document.getElementById('signup-name')?.focus();
  }, []);

  const passwordHint =
    password.length === 0
      ? 'At least 6 characters. 8 or more is stronger.'
      : password.length < 6
        ? 'Too short — add a few more characters.'
        : password.length < 8
          ? 'Acceptable. Longer passwords are harder to guess.'
          : 'Looks good.';

  const focusFirstInvalid = () => {
    requestAnimationFrame(() => {
      formRef.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
    });
  };

  const handleResend = async () => {
    if (!verifyEmail) return;
    setBusy(true);
    setFormError(null);
    try {
      const result = await resendAdminVerification(verifyEmail, password);
      setVerifyNote(
        result === 'sent'
          ? `Verification link sent to ${verifyEmail}. Open it, then log in.`
          : 'Your email is verified. Log in to continue.',
      );
    } catch (error) {
      setFormError(signupErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const nextNameError = !name.trim() ? 'Name is required.' : null;
    const trimmedEmail = email.trim();
    const nextEmailError = !trimmedEmail
      ? 'Email is required.'
      : !isValidEmail(trimmedEmail)
        ? 'Enter a valid email address.'
        : null;
    const nextRoleError = !inviteId && !requestedRole.trim() ? 'Requested role is required.' : null;
    const nextCodeError = !inviteId && !code.trim() ? 'Access code is required.' : null;
    const nextPasswordError = !password
      ? 'Password is required.'
      : password.length < 6
        ? 'Password must be at least 6 characters.'
        : null;
    const nextPassword2Error = !password2
      ? 'Confirm your password.'
      : password && password2 !== password
        ? 'Passwords do not match.'
        : null;

    setNameError(nextNameError);
    setEmailError(nextEmailError);
    setRoleError(nextRoleError);
    setCodeError(nextCodeError);
    setPasswordError(nextPasswordError);
    setPassword2Error(nextPassword2Error);

    if (
      nextNameError ||
      nextEmailError ||
      nextRoleError ||
      nextCodeError ||
      nextPasswordError ||
      nextPassword2Error
    ) {
      setFormError(null);
      focusFirstInvalid();
      return;
    }

    setBusy(true);
    setFormError(null);
    try {
      if (inviteId) {
        await registerAdminFromInvite({
          fullName: name.trim(),
          email: trimmedEmail,
          password,
          inviteId,
        });
        await reloadProfile();
        router.push('/admin/dashboard');
      } else {
        await registerAdmin({
          fullName: name.trim(),
          email: trimmedEmail,
          password,
          requestedRole: requestedRole.trim(),
          accessCode: code.trim(),
        });
        await reloadProfile();
        router.push('/admin/pending');
      }
    } catch (error) {
      if (error instanceof EmailVerificationRequiredError) {
        setVerifyEmail(error.email);
        setVerifyNote(error.message);
      } else {
        setFormError(signupErrorMessage(error));
      }
      setBusy(false);
    }
  };

  if (verifyEmail) {
    return (
      <AuthPageShell>
        <div className="auth-card auth-card--status" data-auth="">
          <div className="auth-card__intro">
            <h1 className="auth-card__title">Verify your email</h1>
            <p className="auth-card__lead" role="status">
              {verifyNote}
            </p>
          </div>
          {formError ? (
            <p role="alert" className="auth-card__alert">
              {formError}
            </p>
          ) : null}
          <div className="auth-card__actions">
            <Button variant="primary" onDark fullWidth href="/admin/login/">
              Go to log in
            </Button>
            <Button variant="secondary" onDark fullWidth onClick={() => void handleResend()} disabled={busy}>
              Resend verification email
            </Button>
          </div>
        </div>
      </AuthPageShell>
    );
  }

  return (
    <AuthPageShell>
      <form
        ref={formRef}
        className="auth-card auth-card--signup"
        data-auth=""
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="auth-card__intro">
          <h1 className="auth-card__title">
            {inviteId ? 'Accept invite' : 'Create account'}
          </h1>
          <p className="auth-card__lead">
            {inviteId
              ? 'Use the same email the invite was issued for. Access opens right after signup.'
              : 'Self-registration stays pending until a superadmin approves you.'}
          </p>
        </div>

        <Input
          id="signup-name"
          name="name"
          label="Name"
          autoComplete="name"
          placeholder="Full name"
          value={name}
          disabled={busy}
          onChange={(e) => {
            setName(e.target.value);
            if (nameError) setNameError(null);
          }}
          required
          error={nameError}
        />
        <Input
          id="signup-email"
          name="email"
          label="Institutional or team email"
          type="email"
          inputMode="email"
          autoComplete="email"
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
        {!inviteId ? (
          <>
            <Select
              id="signup-role"
              label="Requested role"
              options={REQUESTED_ROLE_OPTIONS}
              placeholder="Select a role"
              value={requestedRole}
              disabled={busy}
              onChange={(e) => {
                setRequestedRole(e.target.value);
                if (roleError) setRoleError(null);
              }}
              required
              error={roleError}
              helperText="Shown during approval. Does not grant access by itself."
            />
            <Input
              id="signup-code"
              name="accessCode"
              label="Access code"
              autoComplete="one-time-code"
              placeholder="Shared with the proponent team"
              value={code}
              disabled={busy}
              spellCheck={false}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                if (codeError) setCodeError(null);
              }}
              required
              error={codeError}
              helperText="Required for self-registration. Case does not matter."
            />
          </>
        ) : null}
        <Input
          id="signup-password"
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          value={password}
          disabled={busy}
          onChange={(e) => {
            setPassword(e.target.value);
            if (passwordError) setPasswordError(null);
          }}
          required
          error={passwordError}
          helperText={passwordHint}
        />
        <Input
          id="signup-password2"
          name="passwordConfirm"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={password2}
          disabled={busy}
          onChange={(e) => {
            setPassword2(e.target.value);
            if (password2Error) setPassword2Error(null);
          }}
          required
          error={password2Error}
        />

        {formError ? (
          <p role="alert" className="auth-card__alert">
            {formError}
          </p>
        ) : null}

        <div className="auth-card__actions">
          <Button variant="primary" onDark type="submit" fullWidth loading={busy} disabled={busy}>
            {busy
              ? 'Creating account…'
              : inviteId
                ? 'Create account from invite'
                : 'Create account'}
          </Button>
        </div>

        <p className="auth-card__footer">
          Already have an account?{' '}
          <Link href="/admin/login/" className="auth-card__link">
            Log in
          </Link>
        </p>
      </form>

      <p className="auth-page__back">
        <Link href="/">Back to the resident site</Link>
      </p>
    </AuthPageShell>
  );
}
