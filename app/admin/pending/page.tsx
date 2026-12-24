'use client';

import { AuthCardLoading, AuthPageShell } from '@/components/admin/AuthPageShell';
import { Button } from '@/components/admin/ui';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useAdminRouteGate } from '@/lib/auth/useAdminRouteGate';
import { goToAdminLogin } from '@/lib/firebase/auth';

export default function AdminPendingPage() {
  const { logout } = useAuth();
  const { ready, user, allowRender } = useAdminRouteGate('pending');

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

  return (
    <AuthPageShell sessionEmail={user.email} onLogout={handleLogout}>
      <div className="auth-card auth-card--status" data-auth="">
        <div className="auth-card__intro">
          <h1 className="auth-card__title">Awaiting approval</h1>
          <p className="auth-card__lead">
            Your account is waiting for a superadmin to approve access. The dashboard and survey
            data stay closed until then.
          </p>
        </div>
        {user.requestedRole ? (
          <p className="auth-card__meta">Requested role: {user.requestedRole}</p>
        ) : null}
        <div className="auth-card__actions">
          <Button variant="primary" fullWidth href="/">
            Go to the resident site
          </Button>
          <Button variant="secondary" fullWidth onClick={handleLogout}>
            Log out
          </Button>
        </div>
      </div>
    </AuthPageShell>
  );
}
