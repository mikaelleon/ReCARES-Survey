'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AdminPageTransition } from '@/components/admin/AdminPageTransition';
import { AdminTopBar } from '@/components/dashboard/AdminTopBar';
import { SidebarNav } from '@/components/dashboard/SidebarNav';
import { AdminWorkspaceLoader } from '@/components/admin/AdminWorkspaceLoader';
import { FirestoreBlockedNotice } from '@/components/admin/FirestoreBlockedNotice';
import { AdminNotificationsProvider } from '@/lib/admin/useAdminNotifications';
import { SurveyResponsesProvider } from '@/lib/admin/useSurveyResponses';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useAdminRouteGate } from '@/lib/auth/useAdminRouteGate';

const COLLAPSE_KEY = 'recares-admin-sidebar-collapsed';

/**
 * Active-admin chrome: left sidebar (with account footer) + main column.
 * Top bar is mobile-only (drawer trigger).
 * `fitViewport` locks the shell to 100dvh with no page scroll (Dashboard).
 */
export function AdminAppShell({
  children,
  fitViewport = false,
}: {
  children: ReactNode;
  fitViewport?: boolean;
}) {
  const { firestoreError } = useAuth();
  const { ready, user, allowRender } = useAdminRouteGate('active');
  const [navOpen, setNavOpen] = useState(false);
  // Read before first paint so a saved collapsed rail never flashes open.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return sessionStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const mainRef = useRef<HTMLDivElement | null>(null);
  const onOpenChange = useCallback((open: boolean) => setNavOpen(open), []);

  useEffect(() => {
    if (!fitViewport) return;
    const root = document.documentElement;
    root.classList.add('admin-fit-viewport');
    return () => root.classList.remove('admin-fit-viewport');
  }, [fitViewport]);

  // While the phone drawer is open, the page behind it is out of reach for keyboards and screen readers.
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    if (navOpen) main.setAttribute('inert', '');
    else main.removeAttribute('inert');
    return () => main.removeAttribute('inert');
  }, [navOpen]);

  const onCollapsedChange = useCallback((next: boolean) => {
    setCollapsed(next);
    try {
      sessionStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, []);

  if (!ready || !allowRender || !user) {
    return <AdminWorkspaceLoader />;
  }

  return (
    <AdminNotificationsProvider>
    <div
      className={`admin-app${collapsed ? ' is-sidebar-collapsed' : ''}${fitViewport ? ' is-fit-viewport' : ''}`}
    >
      <SidebarNav
        open={navOpen}
        onOpenChange={onOpenChange}
        collapsed={collapsed}
        onCollapsedChange={onCollapsedChange}
      />
      <div className="admin-app__main" ref={mainRef}>
        <AdminTopBar onOpenNav={() => setNavOpen(true)} navOpen={navOpen} />
        <div className="admin-app__content">
          {firestoreError ? (
            <div style={{ maxWidth: 720, margin: '0 0 16px' }}>
              <FirestoreBlockedNotice message={firestoreError} />
            </div>
          ) : null}
          <SurveyResponsesProvider>
            <AdminPageTransition>{children}</AdminPageTransition>
          </SurveyResponsesProvider>
        </div>
      </div>
    </div>
    </AdminNotificationsProvider>
  );
}
