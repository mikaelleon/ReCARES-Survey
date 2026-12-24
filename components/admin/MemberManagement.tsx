'use client';

import { Ban, Trash2, UserMinus, X, ShieldCheck, ArrowUpDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConfirmDeleteModal } from '@/components/admin/ConfirmDeleteModal';
import { CountLedger } from '@/components/admin/CountLedger';
import { AccessCodeDrawer } from '@/components/admin/members/AccessCodeDrawer';
import { AccessFields } from '@/components/admin/members/AccessFields';
import { MembersDrawer } from '@/components/admin/members/MembersDrawer';
import {
  accessSummary,
  RosterList,
  RosterSkeleton,
  type RosterEntry,
  type RosterKind,
} from '@/components/admin/members/RosterList';
import {
  EMAIL_RE,
  formatRemovedAt,
  matchesQuery,
  noSignInMethod,
  requestedToRole,
  roleForFilter,
  sortInvites,
  sortMembers,
  type MemberSort,
  type RoleFilter,
} from '@/components/admin/members/rosterUtils';
import { useMemberRoster } from '@/components/admin/members/useMemberRoster';
import { PageHeading } from '@/components/admin/PageHeading';
import {
  Button,
  DelayedLoading,
  EmptyState,
  IconButton,
  SearchField,
  Select,
  TextInput,
} from '@/components/admin/ui';
import {
  ADMIN_ROLE_LABELS,
  emptyPermissions,
  isAssignableRole,
  type AdminPermissions,
  type AdminRole,
} from '@/lib/admin/access';
import { useAuth } from '@/lib/auth/AuthProvider';
import {
  approvePendingAdmin,
  createInvite,
  inviteSignupUrl,
  permanentlyDeleteRemovedAdmin,
  rejectPendingAdmin,
  removeActiveMember,
  revokeInvite,
  updateActiveMember,
  type AdminMemberRow,
} from '@/lib/firebase/adminManage';

const ROLE_FILTER_OPTIONS = [
  { value: 'all', label: 'All roles' },
  { value: 'admin', label: ADMIN_ROLE_LABELS.admin },
  { value: 'adviser', label: ADMIN_ROLE_LABELS.adviser },
  { value: 'superadmin', label: ADMIN_ROLE_LABELS.superadmin },
];

const SORT_OPTIONS = [
  { value: 'name_asc', label: 'Name (A-Z)' },
  { value: 'joined_desc', label: 'Recently joined' },
  { value: 'joined_asc', label: 'Oldest first' },
];

const OFFLINE_MESSAGE = 'You’re offline. Reconnect, then try again.';
const FAILED_MESSAGE = 'That action failed. Check your connection and permissions.';

/**
 * Superadmin-only roster: pending requests, unused invites, active members and removed
 * records as one ruled list, filtered by the ledger above it.
 */
export function MemberManagement() {
  const { user, isSuperadmin } = useAuth();
  const canManage = isSuperadmin;
  const { pending, active, removed, invites, loaded, failed, reload } = useMemberRoster(
    Boolean(user),
    isSuperadmin,
  );

  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(null), 5000);
    return () => window.clearTimeout(timer);
  }, [note]);
  const [busy, setBusy] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    body: string;
    label: string;
    action: () => void;
  } | null>(null);

  const [stage, setStage] = useState<'all' | RosterKind>('all');
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [sortBy, setSortBy] = useState<MemberSort>('name_asc');

  const [panel, setPanel] = useState<'invite' | 'edit' | 'code' | null>(null);
  /** Errors raised from a drawer are shown in it, not on the page behind. */
  const [panelError, setPanelError] = useState<string | null>(null);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<AdminRole>('admin');
  const [invitePerms, setInvitePerms] = useState<AdminPermissions>(emptyPermissions());
  const [inviteEmailError, setInviteEmailError] = useState<string | null>(null);
  const [inviteDuplicateWarn, setInviteDuplicateWarn] = useState(false);

  // Kept after the drawer closes so its words don't change while it slides out.
  const [target, setTarget] = useState<AdminMemberRow | null>(null);
  const [editRole, setEditRole] = useState<AdminRole>('admin');
  const [editPerms, setEditPerms] = useState<AdminPermissions>(emptyPermissions());
  const approving = target?.status === 'pending';

  if (!user) return null;

  /** The live roster updates itself; this only reports how the write went. */
  const run = async (
    action: () => Promise<unknown>,
    success: string | null,
    report: (message: string) => void = setError,
  ): Promise<boolean> => {
    setError(null);
    setPanelError(null);
    setNote(null);
    // Offline, Firestore would hold the write and the button would spin until reconnect.
    if (!navigator.onLine) {
      report(OFFLINE_MESSAGE);
      return false;
    }
    setBusy(true);
    try {
      await action();
      setNote(success);
      return true;
    } catch {
      report(FAILED_MESSAGE);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const closePanel = () => {
    if (panel === 'invite') {
      setInviteEmail('');
      setInviteRole('admin');
      setInvitePerms(emptyPermissions());
      setInviteEmailError(null);
      setInviteDuplicateWarn(false);
    }
    setPanelError(null);
    setPanel(null);
  };

  const openPanel = (next: 'invite' | 'code') => {
    setPanelError(null);
    setPanel(next);
  };

  /** Editing an active member, or choosing what a pending one gets on approval. */
  const openMember = (member: AdminMemberRow) => {
    setPanelError(null);
    setTarget(member);
    setEditRole(
      member.status === 'pending'
        ? requestedToRole(member.requestedRole) ?? 'admin'
        : member.role && isAssignableRole(member.role)
          ? member.role
          : 'admin',
    );
    setEditPerms({ ...emptyPermissions(), ...member.permissions });
    setPanel('edit');
  };

  const saveMember = async () => {
    if (!target) return;
    const ok = await run(
      () =>
        approving
          ? approvePendingAdmin({
              uid: target.uid,
              role: editRole,
              permissions: editPerms,
              approvedBy: user.uid,
            })
          : updateActiveMember({ uid: target.uid, role: editRole, permissions: editPerms }),
      `${approving ? 'Approved' : 'Updated'} ${target.email}.`,
      setPanelError,
    );
    if (ok) setPanel(null);
  };

  const submitInvite = async () => {
    const trimmed = inviteEmail.trim().toLowerCase();
    if (!EMAIL_RE.test(trimmed)) {
      setInviteEmailError('Enter a valid email address.');
      return;
    }
    const duplicate = invites.some((row) => row.email.trim().toLowerCase() === trimmed);
    if (duplicate && !inviteDuplicateWarn) {
      setInviteDuplicateWarn(true);
      setInviteEmailError('A pending invite already exists for this email.');
      return;
    }

    let inviteId = '';
    const ok = await run(
      async () => {
        const created = await createInvite({
          email: trimmed,
          role: inviteRole,
          permissions: invitePerms,
          createdBy: user.uid,
        });
        inviteId = created.id;
      },
      null,
      setPanelError,
    );
    if (!ok) return;
    closePanel();
    try {
      await navigator.clipboard.writeText(inviteSignupUrl(inviteId));
      setNote('Invite created. Signup link copied to clipboard.');
    } catch {
      setNote('Invite created. Use Copy link on their row to share it.');
    }
  };

  const copyInviteLink = (inviteId: string) => {
    setError(null);
    const link = inviteSignupUrl(inviteId);
    void navigator.clipboard.writeText(link).then(
      () => setNote('Invite link copied.'),
      () => setError(`Could not copy. The link is ${link}`),
    );
  };

  const toggleStage = (next: RosterKind) => setStage((prev) => (prev === next ? 'all' : next));
  const ledgerRows = (
    [
      ['active', 'Active', active.length, 'can sign in'],
      ['invited', 'Invited', invites.length, 'link not used yet'],
      ['pending', 'Pending approval', pending.length, canManage ? 'waiting on you' : 'waiting'],
      ['removed', 'Removed', removed.length, 'access ended'],
    ] as const
  )
    // Only superadmins can see invites; a 0 for anyone else would be wrong.
    .filter(([kind]) => canManage || kind !== 'invited')
    .map(([kind, label, value, hint]) => ({
      label,
      value,
      note: hint,
      active: stage === kind,
      onSelect: () => toggleStage(kind),
    }));
  const search = query.trim();
  const filtersOn = Boolean(search || roleFilter !== 'all' || stage !== 'all');
  const clearFilters = () => {
    setQuery('');
    setRoleFilter('all');
    setStage('all');
  };
  const showKind = (kind: RosterKind) => (stage === 'all' ? kind !== 'removed' : stage === kind);
  const shownMembers = (rows: AdminMemberRow[]) =>
    sortMembers(
      rows.filter(
        (row) =>
          matchesQuery(row.fullName, row.email, query) &&
          (roleFilter === 'all' || roleForFilter(row) === roleFilter),
      ),
      sortBy,
    );

  // In each row the destructive action is first and pushed to the far side of the main one.
  const entries: RosterEntry[] = [];
  if (showKind('pending')) {
    for (const account of shownMembers(pending)) {
      entries.push({
        key: `pending-${account.uid}`,
        kind: 'pending',
        name: account.fullName || 'Unnamed',
        email: account.email,
        role: account.requestedRole || 'admin',
        access: 'Set when approved',
        signIn: null,
        status: 'Waiting for approval',
        isSelf: false,
        actions: canManage ? (
          <>
            <IconButton
              className="mem-row__danger"
              variant="danger"
              label={`Reject ${account.email}`}
              icon={<X size={18} />}
              disabled={busy}
              onClick={() =>
                setPendingConfirm({
                  title: `Reject ${account.email}?`,
                  body: 'Their pending profile is deleted. They can request access again with the access code.',
                  label: 'Reject request',
                  action: () =>
                    void run(() => rejectPendingAdmin(account.uid), `Rejected ${account.email}.`),
                })
              }
            />
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => openMember(account)}>
              Approve
            </Button>
          </>
        ) : null,
      });
    }
  }
  if (showKind('invited')) {
    const shown = invites.filter(
      (row) =>
        matchesQuery(undefined, row.email, query) &&
        (roleFilter === 'all' || row.role === roleFilter),
    );
    for (const invite of sortInvites(shown, sortBy)) {
      const summary = accessSummary(invite.role, invite.permissions);
      entries.push({
        key: `invited-${invite.id}`,
        kind: 'invited',
        name: invite.email,
        email: invite.email,
        role: invite.role,
        access: summary.access,
        signIn: summary.signIn,
        status: 'Invite not used yet',
        isSelf: false,
        actions: canManage ? (
          <>
            <IconButton
              className="mem-row__danger"
              variant="danger"
              label={`Revoke invite for ${invite.email}`}
              icon={<Ban size={18} />}
              disabled={busy}
              onClick={() =>
                setPendingConfirm({
                  title: `Revoke invite for ${invite.email}?`,
                  body: 'The signup link stops working immediately. You can create a new invite later.',
                  label: 'Revoke invite',
                  action: () =>
                    void run(() => revokeInvite(invite.id), `Revoked invite for ${invite.email}.`),
                })
              }
            />
            <Button variant="secondary" size="sm" onClick={() => copyInviteLink(invite.id)}>
              Copy link
            </Button>
          </>
        ) : null,
      });
    }
  }
  if (showKind('active')) {
    for (const member of shownMembers(active)) {
      const summary = accessSummary(member.role, member.permissions);
      entries.push({
        key: `active-${member.uid}`,
        kind: 'active',
        name: member.fullName || 'Unnamed',
        email: member.email,
        role: member.role || 'admin',
        access: summary.access,
        signIn: summary.signIn,
        status: null,
        isSelf: member.uid === user.uid,
        actions: canManage ? (
          <>
            {member.uid !== user.uid ? (
              <IconButton
                className="mem-row__danger"
                variant="danger"
                label={`Remove access for ${member.email}`}
                icon={<UserMinus size={18} />}
                disabled={busy}
                onClick={() =>
                  setPendingConfirm({
                    title: `Remove access for ${member.email}?`,
                    body: 'They lose access to the workspace right away. This is a soft removal: the record is kept under Removed and can be deleted permanently later.',
                    label: 'Remove access',
                    action: () =>
                      void run(
                        () => removeActiveMember({ uid: member.uid, removedBy: user.uid }),
                        `Removed ${member.email}.`,
                      ),
                  })
                }
              />
            ) : null}
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => openMember(member)}>
              Edit
            </Button>
          </>
        ) : null,
      });
    }
  }
  if (showKind('removed')) {
    for (const member of shownMembers(removed)) {
      entries.push({
        key: `removed-${member.uid}`,
        kind: 'removed',
        name: member.fullName || 'Unnamed',
        email: member.email,
        role: member.role || 'admin',
        access: 'No access',
        signIn: null,
        status: `Removed ${formatRemovedAt(member.removedAt)}`,
        isSelf: false,
        actions: canManage ? (
          <Button
            variant="secondary"
            className="mem-row__delete"
            size="sm"
            icon={<Trash2 size={16} aria-hidden="true" />}
            disabled={busy}
            onClick={() =>
              setPendingConfirm({
                title: `Permanently delete ${member.email}?`,
                body: 'The removed record is deleted for good. This cannot be undone. Disabling the sign-in account still needs a Cloud Function.',
                label: 'Delete forever',
                action: () =>
                  void run(
                    () => permanentlyDeleteRemovedAdmin(member.uid),
                    `Permanently deleted ${member.email}.`,
                  ),
              })
            }
          >
            Delete forever
          </Button>
        ) : null,
      });
    }
  }

  return (
    <section className="dash-page members-page" aria-labelledby="admin-members-title">
      <div className="dash-page__header">
        <PageHeading id="admin-members-title" title="Members" sub={"Who can use this workspace. Invite teammates, approve access requests, and change roles and page permissions."} />
        <div className="dash-page__tools adm-actions">
          {canManage ? (
            <>
              <Button variant="secondary" onClick={() => openPanel('code')}>
                Manage access code
              </Button>
              <Button onClick={() => openPanel('invite')}>
                Add member
              </Button>
            </>
          ) : (
            <p className="members-page__readonly-hint">View only. Role changes need a superadmin</p>
          )}
        </div>
      </div>

      {failed && loaded ? (
        <div className="mem-note mem-note--error" role="alert">
          <p>Live updates stopped. This list may be out of date.</p>
          <Button variant="secondary" size="sm" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : null}
      {failed && !loaded ? (
        <EmptyState
          title="Could not load members"
          reason="Check your connection, then try again."
          action={
            <Button variant="secondary" size="sm" onClick={reload}>
              Try again
            </Button>
          }
        />
      ) : null}

      <DelayedLoading
        loading={!loaded && !failed}
        label="Loading members"
        onRetry={reload}
        skeleton={
          <>
            <CountLedger label="Members" total={0} totalNote="" ariaLabel="Members by status" loading rows={ledgerRows} />
            <RosterSkeleton />
          </>
        }
      >
        {loaded ? (
          <>
            <CountLedger
              label="Members"
              total={active.length}
              totalNote="with access"
              ariaLabel="Members by status"
              rows={ledgerRows}
            />

            <div className="adm-bar">
              <div className="mem-toolbar adm-toolbar adm-onerow" role="search">
                <SearchField
                  ariaLabel="Search name or email"
                  placeholder="Search name or email"
                  value={query}
                  onChange={setQuery}
                />
                <Select
                  label="Role"
                  hideLabel
                  icon={ShieldCheck}
                  placeholder={null}
                  options={ROLE_FILTER_OPTIONS}
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
                />
                <Select
                  label="Sort by"
                  hideLabel
                  icon={ArrowUpDown}
                  placeholder={null}
                  options={SORT_OPTIONS}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as MemberSort)}
                />
              </div>
            </div>

            {note ? (
              <p role="status" className="mem-note">
                {note}
              </p>
            ) : null}
            {error ? (
              <p className="mem-note mem-note--error" role="alert">
                {error}
              </p>
            ) : null}

            {entries.length === 0 ? (
              <EmptyState
                title={
                  search ? `No one matches “${search}”` : filtersOn ? 'No one here' : 'No members yet'
                }
                reason={
                  filtersOn
                    ? 'The search, role or status filter is hiding everyone.'
                    : 'People you invite or approve show up here.'
                }
                action={
                  filtersOn ? (
                    <Button variant="secondary" size="sm" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : canManage ? (
                    <Button variant="secondary" size="sm" onClick={() => openPanel('invite')}>
                      Add member
                    </Button>
                  ) : null
                }
              />
            ) : (
              <RosterList entries={entries} />
            )}
          </>
        ) : null}
      </DelayedLoading>

      <ConfirmDeleteModal
        open={pendingConfirm !== null}
        title={pendingConfirm?.title ?? ''}
        body={pendingConfirm?.body ?? ''}
        confirmLabel={pendingConfirm?.label ?? 'Confirm'}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          const next = pendingConfirm;
          setPendingConfirm(null);
          next?.action();
        }}
      />

      {canManage ? (
        <>
          <MembersDrawer
            open={panel === 'invite'}
            title="Add member"
            subtitle="Invite link, sent by you"
            onClose={closePanel}
            footer={
              <>
                <Button variant="secondary" onClick={closePanel}>
                  Cancel
                </Button>
                <Button
                  loading={busy}
                  disabled={!EMAIL_RE.test(inviteEmail.trim()) || noSignInMethod(invitePerms)}
                  onClick={() => void submitInvite()}
                >
                  {inviteDuplicateWarn ? 'Create invite anyway' : 'Create invite link'}
                </Button>
              </>
            }
          >
            <p className="admin-member-modal__lead">
              Creates an unused invite. Copy the signup link and send it yourself. The app does not
              email.
            </p>
            {panelError ? (
              <p className="na-error" role="alert">
                {panelError}
              </p>
            ) : null}
            <TextInput
              label="Email"
              type="email"
              placeholder="name@ub.edu.ph"
              value={inviteEmail}
              onChange={(event) => {
                setInviteEmail(event.target.value);
                setInviteEmailError(null);
                setInviteDuplicateWarn(false);
              }}
              required
              error={inviteEmailError}
            />
            <AccessFields
              role={inviteRole}
              onRoleChange={setInviteRole}
              permissions={invitePerms}
              onPermissionsChange={setInvitePerms}
            />
          </MembersDrawer>

          <MembersDrawer
            open={panel === 'edit'}
            title={approving ? 'Approve member' : 'Edit member'}
            subtitle={target ? `${target.fullName || 'Unnamed'} · ${target.email}` : undefined}
            onClose={closePanel}
            footer={
              <>
                <Button variant="secondary" onClick={closePanel}>
                  Cancel
                </Button>
                <Button
                  loading={busy}
                  disabled={noSignInMethod(editPerms)}
                  onClick={() => void saveMember()}
                >
                  {approving ? 'Approve member' : 'Save changes'}
                </Button>
              </>
            }
          >
            {panelError ? (
              <p className="na-error" role="alert">
                {panelError}
              </p>
            ) : null}
            <AccessFields
              role={editRole}
              onRoleChange={setEditRole}
              roleDisabled={target?.uid === user.uid}
              permissions={editPerms}
              onPermissionsChange={setEditPerms}
            />
          </MembersDrawer>

          <AccessCodeDrawer open={panel === 'code'} uid={user.uid} onClose={closePanel} />
        </>
      ) : null}
    </section>
  );
}
