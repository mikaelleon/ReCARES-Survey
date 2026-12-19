/**
 * Pure helpers for invite claiming and email verification. No imports, so unit tests can load it.
 */

export class EmailVerificationRequiredError extends Error {
  readonly email: string;
  /** True when a verification email was sent (or Firebase says one was sent very recently). */
  readonly sent: boolean;

  constructor(email: string, sent: boolean) {
    super(
      sent
        ? `We sent a verification link to ${email}. Open it (check spam too), then log in to finish opening your access.`
        : `Verify ${email} before your access can open. We could not send the email just now. Use Resend, or try again in a few minutes.`,
    );
    this.name = 'EmailVerificationRequiredError';
    this.email = email;
    this.sent = sent;
  }
}

/** The rules read the ID token, which can lag behind the user record after the link is clicked. */
export function needsTokenRefresh(emailVerified: boolean, tokenClaim: unknown): boolean {
  return emailVerified && tokenClaim !== true;
}

/** Which account switch on an invite blocks the current provider, if any (unset means allowed). */
export function inviteBlockedMethod(
  permissions: Record<string, boolean | undefined> | undefined,
  signInProvider: string | null | undefined,
): 'password' | 'google' | null {
  if (signInProvider === 'password' && permissions?.signInPassword === false) return 'password';
  if (signInProvider === 'google.com' && permissions?.signInGoogle === false) return 'google';
  return null;
}

let idle: Promise<unknown> = Promise.resolve();

/**
 * Marks a sign-in or sign-up as running. Firebase announces the new session before the admins
 * document is written, so the session loader waits for these to finish before reading it.
 */
export function runAuthFlow<T>(flow: () => Promise<T>): Promise<T> {
  const run = flow();
  idle = Promise.allSettled([idle, run]);
  return run;
}

export async function whenAuthFlowIdle(): Promise<void> {
  let seen: Promise<unknown>;
  do {
    seen = idle;
    await seen;
  } while (seen !== idle);
}
