import type { ReactNode } from 'react';
import {
  DASHBOARD_PERMISSION_KEYS,
  DASHBOARD_PERMISSION_LABELS,
  roleLabel,
  SIGN_IN_OFF_LABELS,
  SIGN_IN_PERMISSION_KEYS,
  type AdminPermissions,
} from '@/lib/admin/access';
import { signInOn } from './rosterUtils';

export type RosterKind = 'active' | 'invited' | 'pending' | 'removed';

export interface RosterEntry {
  key: string;
  kind: RosterKind;
  name: string;
  email: string;
  role: string;
  /** Pages this person can open, as words. */
  access: string;
  /** Sign-in switches that are off, as words; null when nothing is blocked. */
  signIn: string | null;
  /** Only set for rows that are not an active member yet (or any more). */
  status: string | null;
  isSelf: boolean;
  actions: ReactNode;
}

export function accessSummary(
  role: string | null | undefined,
  permissions: AdminPermissions,
): { access: string; signIn: string | null } {
  if (role === 'superadmin') return { access: 'All pages', signIn: null };
  const pages = DASHBOARD_PERMISSION_KEYS.filter((key) => Boolean(permissions[key])).map(
    (key) => DASHBOARD_PERMISSION_LABELS[key],
  );
  const blocked = SIGN_IN_PERMISSION_KEYS.filter((key) => !signInOn(permissions, key)).map(
    (key) => SIGN_IN_OFF_LABELS[key],
  );
  return {
    access: pages.length > 0 ? pages.join(', ') : 'No pages',
    signIn: blocked.length > 0 ? blocked.join(', ') : null,
  };
}

/** One person, one ruled line: who, role, what they can open, and what you can do. */
function RosterRow({ entry }: { entry: RosterEntry }) {
  return (
    <li className={`mem-row mem-row--${entry.kind}`}>
      <div className="mem-row__who">
        <p className="mem-row__name" title={entry.name}>
          {entry.name}
          {entry.isSelf ? <span className="mem-row__you"> (you)</span> : null}
        </p>
        {entry.email && entry.email !== entry.name ? (
          <p className="mem-row__sub" title={entry.email}>
            {entry.email}
          </p>
        ) : null}
      </div>
      <div className="mem-row__role">
        <p>{roleLabel(entry.role)}</p>
        {entry.status ? <p className="mem-row__sub">{entry.status}</p> : null}
      </div>
      <div className="mem-row__access">
        <p>{entry.access}</p>
        {entry.signIn ? <p className="mem-row__sub">{entry.signIn}</p> : null}
      </div>
      <div className="mem-row__actions">{entry.actions}</div>
    </li>
  );
}

export function RosterList({ entries }: { entries: RosterEntry[] }) {
  return (
    <ul className="mem-list" aria-label="Members">
      {entries.map((entry) => (
        <RosterRow key={entry.key} entry={entry} />
      ))}
    </ul>
  );
}

/** Placeholder for the roster: the same grid as a real row, a bar for each line of text. */
export function RosterSkeleton() {
  return (
    <ul className="mem-list" aria-hidden="true">
      {Array.from({ length: 3 }, (_, i) => {
        const delay = { animationDelay: `${i * -150}ms` };
        return (
          <li key={i} className="mem-row">
            <div className="mem-row__who">
              <p><span className="skel mem-skel" style={{ width: '46%', ...delay }} /></p>
              <p><span className="skel mem-skel mem-skel--sub" style={{ width: '70%', ...delay }} /></p>
            </div>
            <div className="mem-row__role">
              <p><span className="skel mem-skel" style={{ width: '56%', ...delay }} /></p>
            </div>
            <div className="mem-row__access">
              <p><span className="skel mem-skel" style={{ width: '78%', ...delay }} /></p>
            </div>
            <div className="mem-row__actions" />
          </li>
        );
      })}
    </ul>
  );
}
