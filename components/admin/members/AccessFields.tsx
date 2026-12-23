'use client';

import { Select, Switch } from '@/components/admin/ui';
import {
  ADMIN_ROLE_LABELS,
  ADMIN_ROLE_OPTIONS,
  DASHBOARD_PERMISSION_KEYS,
  DASHBOARD_PERMISSION_LABELS,
  SIGN_IN_PERMISSION_HINTS,
  SIGN_IN_PERMISSION_KEYS,
  SIGN_IN_PERMISSION_LABELS,
  type AdminPermissions,
  type AdminRole,
} from '@/lib/admin/access';
import { noSignInMethod, signInOn } from './rosterUtils';

const ROLE_SELECT_OPTIONS = ADMIN_ROLE_OPTIONS.map((role) => ({
  value: role,
  label: ADMIN_ROLE_LABELS[role],
}));

/** Role, page access and sign-in methods: the same block for invite, approve and edit. */
export function AccessFields({
  role,
  onRoleChange,
  roleDisabled = false,
  permissions,
  onPermissionsChange,
}: {
  role: AdminRole;
  onRoleChange: (role: AdminRole) => void;
  roleDisabled?: boolean;
  permissions: AdminPermissions;
  onPermissionsChange: (next: AdminPermissions) => void;
}) {
  const set = (key: string, on: boolean) => onPermissionsChange({ ...permissions, [key]: on });

  return (
    <>
      <Select
        label="Role"
        placeholder={null}
        options={ROLE_SELECT_OPTIONS}
        value={role}
        disabled={roleDisabled}
        onChange={(event) => onRoleChange(event.target.value as AdminRole)}
      />
      <div className="admin-member-modal__field" role="group" aria-label="Pages">
        <span className="admin-member-modal__label">Pages</span>
        <p className="admin-member-modal__hint">
          {role === 'superadmin'
            ? 'Superadmins can open every page.'
            : 'Choose which pages this person can open.'}
        </p>
        <div className="mem-switches">
          {DASHBOARD_PERMISSION_KEYS.map((key) => (
            <Switch
              key={key}
              label={DASHBOARD_PERMISSION_LABELS[key]}
              checked={role === 'superadmin' || Boolean(permissions[key])}
              disabled={role === 'superadmin'}
              onChange={(on) => set(key, on)}
            />
          ))}
        </div>
      </div>
      <div className="admin-member-modal__field" role="group" aria-label="Sign-in">
        <span className="admin-member-modal__label">Sign-in</span>
        <p className="admin-member-modal__hint">
          {noSignInMethod(permissions)
            ? 'Keep at least one way to sign in on, or this person is locked out.'
            : 'Takes effect at their next sign-in. Superadmins are never blocked.'}
        </p>
        <div className="mem-switches">
          {SIGN_IN_PERMISSION_KEYS.map((key) => (
            <Switch
              key={key}
              label={SIGN_IN_PERMISSION_LABELS[key]}
              description={SIGN_IN_PERMISSION_HINTS[key]}
              checked={signInOn(permissions, key)}
              onChange={(on) => set(key, on)}
            />
          ))}
        </div>
      </div>
    </>
  );
}
