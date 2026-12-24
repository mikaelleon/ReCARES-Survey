'use client';

import { RecaresMark } from '@/components/brand/RecaresMark';
import { usePathname } from 'next/navigation';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentType,
  type SVGProps,
} from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  CalendarHeart,
  ChartNoAxesCombined,
  ChevronLeft,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Moon,
  NotebookPen,
  Settings2,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { AdminNavLink } from '@/components/admin/AdminNavLink';
import { ChangePasswordDialog } from '@/components/admin/ChangePasswordDialog';
import { isSignInAllowed, roleLabel } from '@/lib/admin/access';
import { useAdminNotifications } from '@/lib/admin/useAdminNotifications';
import { formatAbsoluteTime, formatRelativeTime, hasRealTime } from '@/lib/admin/relativeTime';
import { IconButton } from '@/components/admin/ui/IconButton';
import { useAuth } from '@/lib/auth/AuthProvider';
import { goToAdminLogin } from '@/lib/firebase/auth';
import { useTheme } from '@/lib/theme/ThemeProvider';
import { SIDEBAR_WIDTH, SidebarResizer } from '@/components/dashboard/SidebarResizer';
import '@/styles/sidebar-resize.css';

type IconType = ComponentType<
  SVGProps<SVGSVGElement> & { size?: number | string; strokeWidth?: number | string }
>;

function isActivePath(pathname: string, href: string): boolean {
  const normalized = pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  const target = href.endsWith('/') ? href.slice(0, -1) : href;
  return normalized === target;
}

/** How many unread notifications point at this page. Quiet by design: the bell stays the loud one. */
function WaitingCount({ count, label }: { count: number; label: string }) {
  if (count <= 0) return null;
  return (
    <span className="admin-sidebar__count">
      <span aria-hidden="true">{count > 9 ? '9+' : count}</span>
      <span className="visually-hidden">{`, ${count} new in ${label}`}</span>
    </span>
  );
}

function initials(name?: string, email?: string): string {
  const base = (name || email || '?').trim();
  const parts = base.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
  }
  return base.slice(0, 2).toUpperCase();
}

/**
 * Persistent left nav for active proponent / superadmin app pages.
 * Desktop: fixed sidebar (collapsible to icon-only). Mobile: drawer.
 */
export function SidebarNav({
  open,
  onOpenChange,
  collapsed = false,
  onCollapsedChange,
  width = SIDEBAR_WIDTH.fallback,
  onWidthChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  width?: number;
  onWidthChange?: (width: number) => void;
}) {
  const pathname = usePathname() || '';
  const { user, logout, can, isSuperadmin, canTeamOps } = useAuth();
  const {
    items: notifications,
    unreadCount,
    markRead,
    markUnread,
    markAllRead,
  } = useAdminNotifications();
  const [now, setNow] = useState(() => Date.now());
  const { theme, toggleTheme, themeLabel } = useTheme();
  const titleId = useId();
  const bellId = useId();
  const [bellOpen, setBellOpen] = useState(false);
  // Keep the popover mounted for its exit animation.
  const [bellMounted, setBellMounted] = useState(false);
  const bellRef = useRef<HTMLDivElement | null>(null);
  const asideRef = useRef<HTMLElement | null>(null);
  const [passwordOpen, setPasswordOpen] = useState(false);

  useEffect(() => {
    if (bellOpen) {
      setBellMounted(true);
      return;
    }
    const timer = window.setTimeout(() => setBellMounted(false), 140);
    return () => window.clearTimeout(timer);
  }, [bellOpen]);

  useEffect(() => {
    onOpenChange(false);
    setBellOpen(false);
  }, [pathname, onOpenChange]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px)');
    const onChange = () => {
      if (!mq.matches) onOpenChange(false);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [onOpenChange]);

  // Drawer behaviour (phones): Escape closes, Tab stays inside the drawer, the page behind
  // does not scroll, and focus goes back to the menu button when it closes.
  useEffect(() => {
    if (!open) return;
    const aside = asideRef.current;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusables = () =>
      aside
        ? Array.from(
            aside.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => el.getClientRects().length > 0)
        : [];

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onOpenChange(false);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const current = document.activeElement;
      if (event.shiftKey && (current === first || !aside?.contains(current))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (current === last || !aside?.contains(current))) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    const raf = window.requestAnimationFrame(() => {
      const target =
        aside?.querySelector<HTMLElement>('.admin-sidebar__close') ?? focusables()[0];
      target?.focus({ preventScroll: true });
    });
    return () => {
      window.cancelAnimationFrame(raf);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open, onOpenChange]);

  // Keep "5 min ago" honest while the list is open.
  useEffect(() => {
    if (!bellOpen) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [bellOpen]);

  useEffect(() => {
    if (!bellOpen) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node;
      if (bellRef.current && !bellRef.current.contains(target)) {
        setBellOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setBellOpen(false);
    };
    window.addEventListener('mousedown', onPointer);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointer);
      window.removeEventListener('keydown', onKey);
    };
  }, [bellOpen]);

  if (!user) return null;

  /** Unread notifications grouped by the page they point at, so each link can say what waits there. */
  const waiting = new Map<string, number>();
  for (const item of notifications) {
    if (item.read) continue;
    const key = (item.href.split('?')[0] ?? '').replace(/\/$/, '');
    waiting.set(key, (waiting.get(key) ?? 0) + 1);
  }
  const waitingFor = (href: string) => waiting.get(href.replace(/\/$/, '')) ?? 0;

  const primaryLinks: { href: string; label: string; Icon: IconType; show: boolean }[] = [
    { href: '/admin/dashboard/', label: 'Dashboard', Icon: LayoutDashboard, show: true },
    {
      href: '/admin/analytics/',
      label: 'Data analytics',
      Icon: ChartNoAxesCombined,
      show: can('responsesDashboard'),
    },
    {
      href: '/admin/interviews/',
      label: 'Interview invites',
      Icon: CalendarHeart,
      show: can('interviewInvites'),
    },
    {
      href: '/admin/notes/',
      label: 'Findings log',
      Icon: NotebookPen,
      show: can('findingNotes'),
    },
    { href: '/admin/reviews/', label: 'Reviews', Icon: MessageSquare, show: true },
    {
      href: '/admin/responses/',
      label: 'Responses',
      Icon: BarChart3,
      show: can('responsesDashboard'),
    },
  ];

  const manageLinks: { href: string; label: string; Icon: IconType; show: boolean }[] = [
    { href: '/admin/inquiries/', label: 'Inquiries', Icon: Inbox, show: canTeamOps },
    { href: '/admin/members/', label: 'Members and invites', Icon: Users, show: canTeamOps },
    { href: '/admin/survey/', label: 'Survey control', Icon: Settings2, show: isSuperadmin },
  ];

  const displayName = user.name || user.email.split('@')[0] || user.email;
  const roleText = roleLabel(user.role);

  const handleLogout = () => {
    void logout().then(() => goToAdminLogin());
  };

  /** A superadmin can switch this off per member (Members → Edit → Sign-in). */
  const canChangePassword = isSignInAllowed(
    { role: user.role, permissions: user.permissions },
    'changePassword',
  );

  return (
    <>
      <button
        type="button"
        className={`admin-sidebar__backdrop${open ? ' is-open' : ''}`}
        aria-label="Close menu"
        tabIndex={open ? 0 : -1}
        aria-hidden={!open}
        onClick={() => onOpenChange(false)}
      />

      <aside
        ref={asideRef}
        id="admin-sidebar-panel"
        className={`admin-sidebar${open ? ' is-open' : ''}${collapsed ? ' is-collapsed' : ''}`}
        aria-label="Admin navigation"
      >
        <div className="admin-sidebar__brand">
          <AdminNavLink
            href="/admin/dashboard/"
            className="admin-sidebar__logo"
            onNavigate={() => onOpenChange(false)}
            title="ReCARES survey administration"
          >
            <RecaresMark size={36} on="dark" />
            <span className="admin-sidebar__logo-text">
              <span className="admin-sidebar__logo-name">ReCARES</span>
              <span className="admin-sidebar__logo-sub">Survey administration</span>
            </span>
          </AdminNavLink>
          {onCollapsedChange ? (
            <button
              type="button"
              className="admin-sidebar__collapse"
              onClick={() => onCollapsedChange(!collapsed)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-expanded={!collapsed}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <ChevronLeft
                size={18}
                strokeWidth={1.5}
                aria-hidden="true"
                className={collapsed ? 'is-flipped' : undefined}
              />
            </button>
          ) : null}
          <button
            type="button"
            className="admin-sidebar__close"
            onClick={() => onOpenChange(false)}
            aria-label="Close menu"
          >
            <X size={22} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <nav className="admin-sidebar__nav" aria-labelledby={titleId}>
          <p id={titleId} className="visually-hidden">
            Admin sections
          </p>

          <p className="admin-sidebar__group-label" aria-hidden="true">
            Workspace
          </p>
          {primaryLinks
            .filter((link) => link.show)
            .map(({ href, label, Icon }) => {
              const active = isActivePath(pathname, href);
              return (
                <AdminNavLink
                  key={href}
                  href={href}
                  className={`admin-sidebar__link${active ? ' is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  title={collapsed ? label : undefined}
                  onNavigate={() => onOpenChange(false)}
                >
                  <Icon className="admin-sidebar__icon" size={18} strokeWidth={1.5} aria-hidden="true" />
                  <span className="admin-sidebar__link-label">{label}</span>
                  <WaitingCount count={waitingFor(href)} label={label} />
                </AdminNavLink>
              );
            })}

          <p className="admin-sidebar__group-label admin-sidebar__group-label--spaced" aria-hidden="true">
            Manage
          </p>
          {manageLinks
            .filter((link) => link.show)
            .map(({ href, label, Icon }) => {
            const active = isActivePath(pathname, href);
            return (
              <AdminNavLink
                key={href}
                href={href}
                className={`admin-sidebar__link${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? label : undefined}
                onNavigate={() => onOpenChange(false)}
              >
                <Icon className="admin-sidebar__icon" size={18} strokeWidth={1.5} aria-hidden="true" />
                <span className="admin-sidebar__link-label">{label}</span>
                <WaitingCount count={waitingFor(href)} label={label} />
              </AdminNavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar__footer">
          <div className="admin-sidebar__tools">
            <div className="admin-sidebar__bell-wrap" ref={bellRef}>
              <button
                type="button"
                className={`admin-sidebar__icon-btn${bellOpen ? ' is-active' : ''}`}
                aria-label={
                  unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'
                }
                aria-expanded={bellOpen}
                aria-controls={bellId}
                onClick={() => setBellOpen((v) => !v)}
              >
                <Bell size={18} strokeWidth={1.5} aria-hidden="true" />
                {unreadCount > 0 ? (
                  <span className="admin-sidebar__bell-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
                ) : null}
              </button>
              {bellMounted ? (
                <div
                  id={bellId}
                  className={`admin-sidebar__popover${bellOpen ? '' : ' is-closing'}`}
                  role="region"
                  aria-label="Notifications"
                  inert={!bellOpen}
                >
                  <div className="admin-sidebar__popover-head">
                    <p className="admin-sidebar__popover-title">
                      Notifications
                    </p>
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        className="admin-sidebar__popover-action"
                        onClick={markAllRead}
                      >
                        Mark all as read
                      </button>
                    ) : null}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="admin-sidebar__empty">
                      <p>You&apos;re all caught up</p>
                      <p>New inquiries, interview opt-ins and access requests appear here.</p>
                      <AdminNavLink
                        href="/admin/dashboard/"
                        className="adm-btn adm-btn--secondary adm-btn--sm is-on-dark"
                        onNavigate={() => {
                          setBellOpen(false);
                          onOpenChange(false);
                        }}
                      >
                        Go to dashboard
                      </AdminNavLink>
                    </div>
                  ) : (
                    <ul className="admin-sidebar__notify-list">
                      {notifications.map((item) => {
                        const real = hasRealTime(item.atMs);
                        return (
                          <li
                            key={item.id}
                            className={`admin-sidebar__notify-row${item.read ? ' is-read' : ' is-unread'}`}
                          >
                            <button
                              type="button"
                              className="admin-sidebar__notify-toggle"
                              aria-label={
                                item.read
                                  ? `Mark "${item.title}" as unread`
                                  : `Mark "${item.title}" as read`
                              }
                              title={item.read ? 'Mark as unread' : 'Mark as read'}
                              onClick={() => (item.read ? markUnread(item.id) : markRead(item.id))}
                            >
                              <span className="admin-sidebar__notify-dot" aria-hidden="true" />
                            </button>
                            <AdminNavLink
                              href={item.href}
                              className="admin-sidebar__notify-link"
                              onNavigate={() => {
                                markRead(item.id);
                                setBellOpen(false);
                                onOpenChange(false);
                              }}
                            >
                              <span className="admin-sidebar__notify-body">
                                <span className="admin-sidebar__notify-title">
                                  {item.title}
                                  <span className="visually-hidden">
                                    {item.read ? ' (read)' : ' (unread)'}
                                  </span>
                                </span>
                                <span className="admin-sidebar__notify-detail">{item.detail}</span>
                                {real ? (
                                  <time
                                    className="admin-sidebar__notify-time"
                                    dateTime={new Date(item.atMs).toISOString()}
                                    title={formatAbsoluteTime(item.atMs)}
                                  >
                                    {formatRelativeTime(item.atMs, now)}
                                  </time>
                                ) : null}
                              </span>
                            </AdminNavLink>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              ) : null}
            </div>
            <IconButton
              onDark
              label={themeLabel}
              onClick={toggleTheme}
              icon={
                theme === 'dark' ? <Sun size={18} strokeWidth={1.5} /> : <Moon size={18} strokeWidth={1.5} />
              }
            />
          </div>

          <div className="admin-sidebar__account">
            <div
              className="admin-sidebar__user"
              title={collapsed ? `${displayName} · ${roleText}` : undefined}
            >
              <span className="admin-avatar admin-avatar--on-dark" aria-hidden="true">
                {initials(user.name, user.email)}
              </span>
              <span className="admin-sidebar__user-text">
                <span className="admin-sidebar__user-name">{displayName}</span>
                <span className="admin-sidebar__user-meta">{roleText}</span>
              </span>
            </div>
            {canChangePassword ? (
              <button
                type="button"
                className="admin-sidebar__logout"
                onClick={() => setPasswordOpen(true)}
                title={collapsed ? 'Change password' : undefined}
              >
                <KeyRound size={16} strokeWidth={1.5} aria-hidden="true" />
                <span className="admin-sidebar__logout-label">Change password</span>
              </button>
            ) : null}
            <button
              type="button"
              className="admin-sidebar__logout"
              onClick={handleLogout}
              title={collapsed ? 'Log out' : undefined}
            >
              <LogOut size={16} strokeWidth={1.5} aria-hidden="true" />
              <span className="admin-sidebar__logout-label">Log out</span>
            </button>
          </div>

          {/* A full load: the resident site must not inherit the admin's on-device cache. */}
          <a
            href="/"
            className="admin-sidebar__resident"
            title={collapsed ? 'Back to resident site' : undefined}
            onClick={() => onOpenChange(false)}
          >
            <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
            <span className="admin-sidebar__resident-label">Back to resident site</span>
          </a>
        </div>

        {onCollapsedChange && onWidthChange ? (
          <SidebarResizer
            width={width}
            collapsed={collapsed}
            onWidthChange={onWidthChange}
            onCollapsedChange={onCollapsedChange}
          />
        ) : null}
      </aside>

      {passwordOpen ? <ChangePasswordDialog onClose={() => setPasswordOpen(false)} /> : null}
    </>
  );
}
