'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { AdminOverlayPortal } from '@/components/admin/AdminOverlayPortal';
import { useDrawerFocus } from '@/components/admin/useDrawerFocus';

const DRAWER_EXIT_MS = 200;

/** Right sidebar panel — enter/exit slide + backdrop fade. */
export function MembersDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const titleId = useId();
  const [rendered, setRendered] = useState(open);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setExiting(false);
      return;
    }
    if (!rendered) return;
    setExiting(true);
    const timer = window.setTimeout(() => {
      setRendered(false);
      setExiting(false);
    }, DRAWER_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [open, rendered]);

  const [panel, setPanel] = useState<HTMLElement | null>(null);
  // Focus, Escape (not while a confirm dialog is on top) and scroll lock.
  useDrawerFocus(rendered && !exiting, panel, onClose);

  if (!rendered) return null;

  return (
    <AdminOverlayPortal>
      <div
        className={`admin-drawer-root members-drawer-root${exiting ? ' is-exiting' : ''}`}
        role="presentation"
      >
        <button
          type="button"
          className={`admin-drawer__backdrop${exiting ? ' is-exiting' : ''}`}
          aria-label="Close panel"
          tabIndex={-1}
          onClick={onClose}
        />
        <aside
          ref={setPanel}
          className={`admin-drawer members-drawer${exiting ? ' is-exiting' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <header className="admin-drawer__head">
            <div>
              <h2 id={titleId} className="admin-drawer__title">
                {title}
              </h2>
              {subtitle ? <p className="admin-drawer__sub">{subtitle}</p> : null}
            </div>
            <button type="button" className="admin-drawer__close" onClick={onClose}>
              Close
            </button>
          </header>
          <div className="admin-drawer__body members-drawer__body">{children}</div>
          {footer ? <footer className="members-drawer__foot">{footer}</footer> : null}
        </aside>
      </div>
    </AdminOverlayPortal>
  );
}
