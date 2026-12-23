import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { api, getGuestToken, tokens } from '../utils/api';
import type { AdminPermissionsMe, CrudAction, ResourceCode, User } from '../types/api';

export interface RegisterInput {
  email: string;
  password: string;
  password_confirm: string;
  first_name: string;
  last_name: string;
  phone_number: string;
}

interface AuthTokens {
  access: string;
  refresh: string;
  user: User;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isStaff: boolean;
  isAdmin: boolean;
  canVerifyBankSlip: boolean;
  adminPermissions: AdminPermissionsMe | null;
  permissionsLoading: boolean;
  refreshPermissions: () => Promise<void>;
  can: (resource: ResourceCode, action?: CrudAction) => boolean;
  canViewReport: (endpoint: string) => boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => void;
  setUser: (u: User) => void;
}

const READ_ONLY_RESOURCES = new Set<ResourceCode>(['payments', 'reports', 'stock_reports']);
const NON_DELETABLE_RESOURCES = new Set<ResourceCode>([
  'products',
  'categories',
  'brands',
  'orders',
  'promotions',
  'coupons',
  'payments',
  'reports',
  'stock_reports'
]);

const AuthContext = createContext<AuthContextValue | null>(null);

function userIsStaff(u: User | null): boolean {
  return Boolean(u && (u.is_superuser || u.role !== 'CUSTOMER'));
}

function userIsAdmin(u: User | null): boolean {
  return Boolean(u && (u.role === 'ADMIN' || u.is_superuser));
}

export function AuthProvider({ children }: { children: ReactNode; }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [adminPermissions, setAdminPermissions] = useState<AdminPermissionsMe | null>(null);
  const [permissionsLoading, setPermissionsLoading] = useState(false);

  const loadPermissions = useCallback(async (u: User | null) => {
    if (!userIsStaff(u)) {
      setAdminPermissions(null);
      setPermissionsLoading(false);
      return;
    }
    setPermissionsLoading(true);
    try {
      const perms = await api<AdminPermissionsMe>('/api/admin/permissions/me/');
      setAdminPermissions(perms);
    } catch {
      setAdminPermissions(null);
    } finally {
      setPermissionsLoading(false);
    }
  }, []);

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setAdminPermissions(null);
      setPermissionsLoading(false);
    };
    window.addEventListener('av:auth-expired', onExpired);
    return () => window.removeEventListener('av:auth-expired', onExpired);
  }, []);

  useEffect(() => {
    if (!tokens.access) {
      setLoading(false);
      return;
    }
    api<User>('/api/auth/profile/').
      then(async (u) => {
        setUser(u);
        await loadPermissions(u);
      }).
      catch(() => {
        tokens.clear();
        setAdminPermissions(null);
      }).
      finally(() => setLoading(false));
  }, [loadPermissions]);

  const finishAuth = useCallback(async (t: AuthTokens) => {
    tokens.set(t.access, t.refresh);
    setUser(t.user);
    await loadPermissions(t.user);
    try {
      await api('/api/cart/merge/', { method: 'POST', body: { guest_token: getGuestToken() } });
    } catch {

      /* merge is best-effort */
    }
    window.dispatchEvent(new Event('av:auth-changed'));
    return t.user;
  }, [loadPermissions]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api<{ data?: AuthTokens; } & Partial<AuthTokens>>('/api/auth/login/', {
        method: 'POST',
        body: { email, password }
      });
      const t = res.data ?? res as AuthTokens;
      return finishAuth(t);
    },
    [finishAuth]
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const res = await api<{ data?: AuthTokens; } & Partial<AuthTokens>>('/api/auth/register/', {
        method: 'POST',
        body: input
      });
      const t = res.data ?? res as AuthTokens;
      return finishAuth(t);
    },
    [finishAuth]
  );

  const logout = useCallback(() => {
    tokens.clear();
    setUser(null);
    setAdminPermissions(null);
    setPermissionsLoading(false);
    window.dispatchEvent(new Event('av:auth-changed'));
  }, []);

  const refreshPermissions = useCallback(async () => {
    await loadPermissions(user);
  }, [loadPermissions, user]);

  const isStaff = userIsStaff(user);
  const isAdmin = userIsAdmin(user) || Boolean(adminPermissions?.is_admin || adminPermissions?.is_superuser);
  const canVerifyBankSlip = isAdmin || user?.role === 'STAFF';

  const can = useCallback(
    (resource: ResourceCode, action: CrudAction = 'view') => {
      if (!user || !isStaff) return false;
      if (READ_ONLY_RESOURCES.has(resource) && action !== 'view') return false;
      if (NON_DELETABLE_RESOURCES.has(resource) && action === 'delete') return false;
      const matrix = adminPermissions?.permissions;
      if (matrix && matrix[resource]) {
        return Boolean(matrix[resource][action]);
      }
      if (isAdmin && !permissionsLoading && !adminPermissions) {
        return true;
      }
      return false;
    },
    [user, isStaff, adminPermissions, isAdmin, permissionsLoading]
  );

  const canViewReport = useCallback(
    (endpoint: string) => {
      if (!user || !isStaff) return false;
      if (adminPermissions?.accessible_reports?.includes(endpoint)) return true;
      if (can('reports', 'view')) return true;
      if (endpoint === '/api/admin/reports/inventory/' && can('stock_reports', 'view')) return true;
      return false;
    },
    [user, isStaff, adminPermissions, can]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isStaff,
      isAdmin,
      canVerifyBankSlip,
      adminPermissions,
      permissionsLoading,
      refreshPermissions,
      can,
      canViewReport,
      login,
      register,
      logout,
      setUser
    }),
    [user, loading, isStaff, isAdmin, canVerifyBankSlip, adminPermissions, permissionsLoading, refreshPermissions, can, canViewReport, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}