'use client';

import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  canAccessTeamOps,
  getAdminAccessState,
  hasPermission,
  type AdminAccessState,
  type AdminPermissions,
  type AdminRole,
  type PermissionKey,
} from '@/lib/admin/access';
import { DEFAULT_SUMMARY_WIDGETS } from '@/lib/admin/summaryWidgets';
import { EmailVerificationRequiredError, whenAuthFlowIdle } from '@/lib/auth/inviteFlow';
import { ensureAdminProfile, logoutAdmin, signInMethodLabel, SIGN_IN_BLOCKED } from '@/lib/firebase/auth';
import { getFirebaseAuth } from '@/lib/firebase/config';

export interface AdminUser {
  uid: string;
  email: string;
  name?: string;
  role: AdminRole | null;
  status?: string;
  requestedRole?: string;
  permissions: AdminPermissions;
  /** Per-admin Summary widget pins. */
  summaryWidgets: string[];
  accessState: AdminAccessState;
  /** Display label for the current provider (Email and Password or Google). */
  signInMethod: string;
  /** True when an admins document exists (any status). */
  hasProfile: boolean;
  /** True only when status === 'active'. */
  authorized: boolean;
}

interface AuthContextValue {
  user: AdminUser | null;
  /** False until the first auth state check finishes. */
  ready: boolean;
  /** Set when Firestore profile reads fail (e.g. Brave Shields / ad blockers). */
  firestoreError: string | null;
  logout: () => Promise<void>;
  reloadProfile: () => Promise<void>;
  can: (key: PermissionKey) => boolean;
  isSuperadmin: boolean;
  /** Members & Inquiries — proponents and superadmins only (not advisers). */
  canTeamOps: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const FIRESTORE_BLOCKED_MESSAGE =
  'Could not reach Cloud Firestore. If you use Brave or an ad blocker, allow trackers/shields for this site, then refresh.';

async function sessionFromUser(
  current: User,
): Promise<{ user: AdminUser; firestoreError: string | null }> {
  const uid = current.uid;
  const email = current.email ?? '';
  const providerId = current.providerData[0]?.providerId;
  let profile = null;
  let firestoreError: string | null = null;
  try {
    profile = await ensureAdminProfile(current);
    if (!profile) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      profile = await ensureAdminProfile(current);
    }
  } catch (error) {
    // Waiting on verification (or a switched-off method) is not a connection problem.
    const expected =
      error instanceof EmailVerificationRequiredError ||
      (error instanceof Error && (Object.values(SIGN_IN_BLOCKED) as string[]).includes(error.message));
    if (!expected) firestoreError = FIRESTORE_BLOCKED_MESSAGE;
  }

  const accessState = getAdminAccessState(profile);
  return {
    firestoreError,
    user: {
      uid,
      email: profile?.email || email,
      name: profile?.fullName || undefined,
      role: profile?.role ?? null,
      status: profile?.status,
      requestedRole: profile?.requestedRole,
      permissions: profile?.permissions ?? {},
      summaryWidgets: profile?.summaryWidgets ?? [...DEFAULT_SUMMARY_WIDGETS],
      accessState,
      signInMethod: signInMethodLabel(providerId),
      hasProfile: Boolean(profile),
      authorized: accessState === 'active',
    },
  };
}

/**
 * Firebase Auth session plus the admins profile.
 * Authenticated without an admins document stays unauthorized.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [ready, setReady] = useState(false);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  const reloadProfile = useCallback(async () => {
    const auth = getFirebaseAuth();
    const current = auth?.currentUser;
    if (!current) {
      setUser(null);
      setFirestoreError(null);
      return;
    }
    await whenAuthFlowIdle();
    if (auth.currentUser?.uid !== current.uid) return;
    const next = await sessionFromUser(current);
    if (auth.currentUser?.uid !== current.uid) return;
    setUser(next.user);
    setFirestoreError(next.firestoreError);
  }, []);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setUser(null);
      setReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setFirestoreError(null);
        setReady(true);
        return;
      }
      // A sign-in or sign-up may still be writing the profile; read it once that has finished.
      const stale = () => auth.currentUser?.uid !== firebaseUser.uid;
      void whenAuthFlowIdle()
        .then(async () => {
          if (stale()) return;
          const session = await sessionFromUser(firebaseUser);
          if (stale()) return;
          setUser(session.user);
          setFirestoreError(session.firestoreError);
          setReady(true);
        })
        .catch(() => {
          setFirestoreError(FIRESTORE_BLOCKED_MESSAGE);
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email ?? '',
            role: null,
            permissions: {},
            accessState: 'unauthenticated',
            signInMethod: signInMethodLabel(firebaseUser.providerData[0]?.providerId),
            hasProfile: false,
            authorized: false,
            summaryWidgets: [...DEFAULT_SUMMARY_WIDGETS],
          });
          setReady(true);
        });
    });

    return unsubscribe;
  }, []);

  const logout = useCallback(async () => {
    await logoutAdmin();
    setUser(null);
    setFirestoreError(null);
  }, []);

  const can = useCallback(
    (key: PermissionKey) => {
      if (!user || !user.authorized) return false;
      return hasPermission(
        {
          fullName: user.name || '',
          email: user.email,
          requestedRole: user.requestedRole || '',
          role: user.role,
          status:
            user.status === 'pending' || user.status === 'removed' || user.status === 'active'
              ? user.status
              : 'pending',
          permissions: user.permissions,
        },
        key,
      );
    },
    [user],
  );

  const isSuperadmin = Boolean(user?.authorized && user.role === 'superadmin');
  const canTeamOps = Boolean(
    user?.authorized &&
      canAccessTeamOps({
        fullName: user.name || '',
        email: user.email,
        requestedRole: user.requestedRole || '',
        role: user.role,
        status: 'active',
        permissions: user.permissions,
      }),
  );

  const value = useMemo(
    () => ({
      user,
      ready,
      firestoreError,
      logout,
      reloadProfile,
      can,
      isSuperadmin,
      canTeamOps,
    }),
    [user, ready, firestoreError, logout, reloadProfile, can, isSuperadmin, canTeamOps],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
