'use client';

import { AdminNavLink } from '@/components/admin/AdminNavLink';

/** Dashboard tile → the matching Responses view. */
export function ResponsesDrilldownLink({ focus, topic }: { focus: string; topic: string }) {
  const href = `/admin/responses/?focus=${encodeURIComponent(focus)}`;
  return (
    <AdminNavLink href={href} className="dash-insight__link">
      View responses<span className="visually-hidden">: {topic}</span> →
    </AdminNavLink>
  );
}
