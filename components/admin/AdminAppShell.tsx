'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { AdminTopBar } from '@/components/dashboard/AdminTopBar';
import { SidebarNav } from '@/components/dashboard/SidebarNav';
import { readSidebarWidth, saveSidebarWidth } from '@/components/dashboard/SidebarResizer';
import { FirestoreBlockedNotice } from '@/components/admin/FirestoreBlockedNotice';
import { DelayedLoading, PageSkeleton } from '@/components/admin/ui/DelayedLoading';
import { useOnline } from '@/lib/ui/useDelayedLoading';
import { AdminNotificationsProvider } from '@/lib/admin/useAdminNotifications';
import { SurveyResponsesProvider } from '@/lib/admin/useSurveyResponses';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useAdminRouteGate } from '@/lib/auth/useAdminRouteGate';

const COLLAPSE_KEY = 'recares-admin-sidebar-collapsed';

/**
 * Active-admin chrome: left sidebar (with account footer) + main column.
 * Top bar is mobile-only (drawer trigger). Mounted once by app/admin/layout.tsx.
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
  const [sidebarWidth, setSidebarWidth] = useState(readSidebarWidth);
  const mainRef = useRef<HTMLDivElement | null>(null);
  const online = useOnline();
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

  const onWidthChange = useCallback((next: number) => {
    setSidebarWidth(next);
    saveSidebarWidth(next);
  }, []);

  if (!ready || !allowRender || !user) {
    return (
      <DelayedLoading
        loading
        label="Opening the admin workspace"
        skeleton={
          <div className="adm-shell-skel" aria-hidden="true">
            <div className="adm-shell-skel__rail" />
            <div className="adm-shell-skel__main">
              <PageSkeleton />
            </div>
          </div>
        }
      />
    );
  }

  return (
    <AdminNotificationsProvider>
    <div
      className={`admin-app${collapsed ? ' is-sidebar-collapsed' : ''}${fitViewport ? ' is-fit-viewport' : ''}`}
      style={{ '--admin-sidebar-user-width': `${sidebarWidth}px` } as CSSProperties}
    >
      <SidebarNav
        open={navOpen}
        onOpenChange={onOpenChange}
        collapsed={collapsed}
        onCollapsedChange={onCollapsedChange}
        width={sidebarWidth}
        onWidthChange={onWidthChange}
      />
      <div className="admin-app__main" ref={mainRef}>
        <AdminTopBar onOpenNav={() => setNavOpen(true)} navOpen={navOpen} />
        <div className="admin-app__content">
          {firestoreError ? (
            <div style={{ maxWidth: 720, margin: '0 0 16px' }}>
              <FirestoreBlockedNotice message={firestoreError} />
            </div>
          ) : null}
          {!online ? (
            <p className="adm-connection adm-offline-bar" role="status">
              You’re offline. Showing what was saved on this device.
            </p>
          ) : null}
          <SurveyResponsesProvider>
            <div className="admin-app__page">{children}</div>
          </SurveyResponsesProvider>
        </div>
      </div>
    </div>
    </AdminNotificationsProvider>
  );
}
