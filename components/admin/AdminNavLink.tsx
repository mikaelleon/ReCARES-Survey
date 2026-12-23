'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

/** Admin sidebar link: a plain client navigation, no transition between screens. */
export function AdminNavLink({
  href,
  className,
  title,
  'aria-current': ariaCurrent,
  onNavigate,
  children,
}: {
  href: string;
  className?: string;
  title?: string;
  'aria-current'?: 'page' | undefined;
  onNavigate?: () => void;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={className}
      title={title}
      aria-current={ariaCurrent}
      onClick={onNavigate}
    >
      {children}
    </Link>
  );
}
