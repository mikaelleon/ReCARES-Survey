'use client';

import type { ReactNode } from 'react';
import { AuthScene } from '@/components/admin/AuthScene';
import { Button, DelayedLoading } from '@/components/admin/ui';
import { SkelLine } from '@/components/ui/Skeleton';
import { RecaresMark } from '@/components/brand/RecaresMark';
import { RecaresWordmark } from '@/components/brand/RecaresWordmark';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { useTheme } from '@/lib/theme/ThemeProvider';

/**
 * Full-viewport auth chrome — no top navbar.
 * Brand leads; theme toggle (and optional session actions) sit in the corner.
 */
export function AuthPageShell({
  children,
  eyebrow = 'Survey administration',
  sessionEmail,
  onLogout,
}: {
  children: ReactNode;
  eyebrow?: string;
  sessionEmail?: string | null;
  onLogout?: () => void;
}) {
  const { toggleTheme, themeLabel } = useTheme();

  return (
    <div className="auth-page">
      <AuthScene />

      <div
        className={`auth-page__tools${sessionEmail || onLogout ? '' : ' auth-page__tools--bare'}`}
      >
        {sessionEmail ? (
          <span className="auth-page__session" title={sessionEmail}>
            {sessionEmail}
          </span>
        ) : null}
        {onLogout ? (
          <Button variant="quiet" size="sm" onClick={onLogout}>
            Log out
          </Button>
        ) : null}
        <ThemeToggle aria-label={themeLabel} onClick={toggleTheme} />
      </div>

      <div className="auth-page__inner">
        <header className="auth-page__brand">
          <RecaresMark size={64} on="auto" priority />
          <RecaresWordmark size={32} />
          <p className="auth-page__eyebrow">{eyebrow}</p>
        </header>
        {children}
      </div>
    </div>
  );
}

/**
 * The card while the session is being checked. Render it inside AuthPageShell, so the scene is
 * there at once and stays put: nothing for a moment, a skeleton if slow, a retry if offline.
 */
export function AuthCardLoading({ label }: { label: string }) {
  return (
    <DelayedLoading
      loading
      label={label}
      skeleton={
        <div className="auth-card auth-card--status" data-auth="" aria-hidden="true">
          <SkelLine size="md" style={{ height: 28 }} />
          <SkelLine size="full" />
          <SkelLine size="full" style={{ height: 44 }} />
          <SkelLine size="full" style={{ height: 44 }} />
        </div>
      }
    />
  );
}
