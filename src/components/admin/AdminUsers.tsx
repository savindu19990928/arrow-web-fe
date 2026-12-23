import { useMemo, useState } from 'react';
import { PlusIcon, SearchIcon, ShieldCheckIcon, Trash2Icon, UsersIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api, asList } from '../../utils/api';
import { errorMessage } from '../../utils/apiError';
import { formatDate, humanize } from '../../utils/format';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../contexts/AuthContext';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import { StatusBadge } from '../ui/StatusBadge';
import { Pager } from '../ui/Pager';
import type {
  AdminPermissionGroup,
  AdminUser,
  CrudAction,
  Paginated,
  PermissionCatalog,
  ResourceCode,
  ResourcePermissionRule,
  Role
} from '../../types/api';

const PAGE_SIZE = 20;

const ROLE_OPTIONS: { value: Role; label: string; desc: string }[] = [
  { value: 'ADMIN', label: 'Admin', desc: 'Full access incl. users, groups, settings, cancel & refund orders.' },
  { value: 'MANAGER', label: 'Manager', desc: 'Catalog, promos, coupons, reviews, orders (delivery), reports.' },
  { value: 'STOCK_MANAGER', label: 'Stock Manager', desc: 'Stock levels, stock movements, and stock report only.' },
  { value: 'ORDER_MANAGER', label: 'Order & Delivery Manager', desc: 'Order status/delivery updates and notifications only.' },
  { value: 'CUSTOM', label: 'Custom Staff', desc: 'Starts with zero permissions; assign via groups or direct rules.' },
  { value: 'STAFF', label: 'Staff (Legacy)', desc: 'Orders (delivery), payments view + bank slip verification.' },
  { value: 'CUSTOMER', label: 'Customer', desc: 'Storefront shopper only (no admin panel access).' }
];

type SubTab = 'users' | 'groups' | 'rules';

export function AdminUsers() {
  const { user: currentUser, refreshPermissions, logout } = useAuth();
  const [tab, setTab] = useState<SubTab>('users');

  const { data: catalog, loading: catalogLoading, error: catalogError, reload: reloadCatalog } = useApi(
    () => api<PermissionCatalog>('/api/admin/permissions/catalog/')
  );

  // Shared groups & staff list for selectors
  const { data: groupsData, loading: groupsLoading, error: groupsError, reload: reloadGroups } = useApi(
    () => api<Paginated<AdminPermissionGroup> | AdminPermissionGroup[]>('/api/admin/permission-groups/', { query: { page_size: 100 } })
  );
  const groups = asList(groupsData);

  const { data: allUsersData, reload: reloadAllUsers } = useApi(
    () => api<Paginated<AdminUser>>('/api/admin/users/', { query: { page_size: 100, ordering: 'email' } })
  );
  const allUsers = asList(allUsersData);

  // Users sub-tab state
  const [userFilters, setUserFilters] = useState({ role: '', is_active: '', search: '' });
  const [searchInput, setSearchInput] = useState('');
  const [userPage, setUserPage] = useState(1);
  const { data: usersData, loading: usersLoading, error: usersError, reload: reloadUsers } = useApi(
    () =>
      api<Paginated<AdminUser>>('/api/admin/users/', {
        query: {
          role: userFilters.role || undefined,
          is_active: userFilters.is_active || undefined,
          search: userFilters.search || undefined,
          page: userPage,
          page_size: PAGE_SIZE
        }
      }),
    [userFilters.role, userFilters.is_active, userFilters.search, userPage]
  );
  const users = asList(usersData);

  const [editingUser, setEditingUser] = useState<AdminUser | 'new' | null>(null);
  const [userForm, setUserForm] = useState({
    email: '',
    first_name: '',
    last_name: '',
    phone_number: '',
    password: '',
    role: 'STOCK_MANAGER' as Role,
    group_ids: [] as number[],
    is_superuser: false
  });
  const [userBusy, setUserBusy] = useState(false);

  // Groups sub-tab state
  const [editingGroup, setEditingGroup] = useState<AdminPermissionGroup | 'new' | null>(null);
  const [groupForm, setGroupForm] = useState({
    name: '',
    description: '',
    member_ids: [] as number[],
    rules: {} as Record<string, { view: boolean; create: boolean; update: boolean; delete: boolean }>
  });
  const [groupBusy, setGroupBusy] = useState(false);

  // Direct resource permissions sub-tab state
  const [ruleFilters, setRuleFilters] = useState({ user: '', group: '', resource: '' });
  const [rulePage, setRulePage] = useState(1);
  const { data: rulesData, loading: rulesLoading, error: rulesError, reload: reloadRules } = useApi(
    () =>
      api<Paginated<ResourcePermissionRule>>('/api/admin/resource-permissions/', {
        query: {
          user: ruleFilters.user || undefined,
          group: ruleFilters.group || undefined,
          resource: ruleFilters.resource || undefined,
          page: rulePage,
          page_size: PAGE_SIZE
        }
      }),
    [ruleFilters.user, ruleFilters.group, ruleFilters.resource, rulePage]
  );
  const directRules = asList(rulesData);
  const [ruleForm, setRuleForm] = useState({
    targetType: 'user' as 'user' | 'group',
    userId: '',
    groupId: '',
    resource: 'stock' as ResourceCode,
    can_view: true,
    can_create: false,
    can_update: false,
    can_delete: false
  });
  const [ruleBusy, setRuleBusy] = useState(false);

  const resourceMap = useMemo(() => {
    const m = new Map<ResourceCode, PermissionCatalog['resources'][number]>();
    catalog?.resources.forEach((r) => m.set(r.code, r));
    return m;
  }, [catalog]);

  const userEmailById = useMemo(() => {
    const m = new Map<number, string>();
    allUsers.forEach((u) => m.set(u.id, u.email));
    return m;
  }, [allUsers]);

  const groupNameById = useMemo(() => {
    const m = new Map<number, string>();
    groups.forEach((g) => m.set(g.id, g.name));
    return m;
  }, [groups]);

  const startNewUser = () => {
    setEditingUser('new');
    setUserForm({
      email: '',
      first_name: '',
      last_name: '',
      phone_number: '',
      password: '',
      role: 'STOCK_MANAGER',
      group_ids: [],
      is_superuser: false
    });
  };

  const startEditUser = (u: AdminUser) => {
    setEditingUser(u);
    setUserForm({
      email: u.email,
      first_name: u.first_name,
      last_name: u.last_name,
      phone_number: u.phone_number,
      password: '',
      role: u.role,
      group_ids: u.permission_group_ids ?? u.permission_groups?.map((g) => g.id) ?? [],
      is_superuser: Boolean(u.is_superuser)
    });
  };

  const saveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserBusy(true);
    try {
      const payload: Record<string, unknown> = {
        email: userForm.email.trim(),
        first_name: userForm.first_name.trim(),
        last_name: userForm.last_name.trim(),
        phone_number: userForm.phone_number.trim(),
        role: userForm.role,
        group_ids: userForm.group_ids
      };
      if (userForm.password.trim()) payload.password = userForm.password.trim();
      if (currentUser?.is_superuser) payload.is_superuser = userForm.is_superuser;

      if (editingUser === 'new') {
        await api('/api/admin/users/', { method: 'POST', body: payload });
        toast.success('User created.');
      } else if (editingUser) {
        await api(`/api/admin/users/${editingUser.id}/`, { method: 'PATCH', body: payload });
        if (editingUser.id === currentUser?.id && payload.password) {
          toast.success('Password updated. Please sign in again.');
          logout();
          return;
        }
        toast.success('User updated.');
        if (editingUser.id === currentUser?.id) await refreshPermissions();
      }
      setEditingUser(null);
      reloadUsers();
      reloadAllUsers();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUserBusy(false);
    }
  };

  const toggleUserActive = async (u: AdminUser) => {
    const action = u.is_active ? 'deactivate' : 'activate';
    if (action === 'deactivate' && !window.confirm(`Deactivate ${u.email}? They will no longer be able to sign in.`)) return;
    setUserBusy(true);
    try {
      await api(`/api/admin/users/${u.id}/${action}/`, { method: 'POST' });
      toast.success(`User ${action === 'deactivate' ? 'deactivated' : 'activated'}.`);
      reloadUsers();
      reloadAllUsers();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUserBusy(false);
    }
  };

  const startNewGroup = () => {
    setEditingGroup('new');
    setGroupForm({ name: '', description: '', member_ids: [], rules: {} });
  };

  const startEditGroup = (g: AdminPermissionGroup) => {
    const rules: typeof groupForm.rules = {};
    (g.permissions ?? []).forEach((p) => {
      rules[p.resource] = {
        view: p.can_view,
        create: p.can_create,
        update: p.can_update,
        delete: p.can_delete
      };
    });
    setEditingGroup(g);
    setGroupForm({
      name: g.name,
      description: g.description ?? '',
      member_ids: g.member_ids ?? [],
      rules
    });
  };

  const toggleGroupRule = (resource: ResourceCode, action: CrudAction, allowed: CrudAction[]) => {
    if (!allowed.includes(action)) return;
    setGroupForm((f) => {
      const current = f.rules[resource] ?? { view: false, create: false, update: false, delete: false };
      const next = { ...current, [action]: !current[action] };
      if (action !== 'view' && next[action]) next.view = true;
      return { ...f, rules: { ...f.rules, [resource]: next } };
    });
  };

  const saveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setGroupBusy(true);
    try {
      const permission_rules = Object.entries(groupForm.rules)
        .filter(([, flags]) => flags.view || flags.create || flags.update || flags.delete)
        .map(([resource, flags]) => ({
          resource: resource as ResourceCode,
          can_view: flags.view,
          can_create: flags.create,
          can_update: flags.update,
          can_delete: flags.delete
        }));

      const body = {
        name: groupForm.name.trim(),
        description: groupForm.description.trim(),
        member_ids: groupForm.member_ids,
        permission_rules
      };

      if (editingGroup === 'new') {
        await api('/api/admin/permission-groups/', { method: 'POST', body });
        toast.success('Permission group created.');
      } else if (editingGroup) {
        await api(`/api/admin/permission-groups/${editingGroup.id}/`, { method: 'PATCH', body });
        toast.success('Permission group updated.');
      }
      setEditingGroup(null);
      reloadGroups();
      reloadUsers();
      reloadRules();
      await refreshPermissions();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setGroupBusy(false);
    }
  };

  const deleteGroup = async (g: AdminPermissionGroup) => {
    if (!window.confirm(`Delete permission group "${g.name}"?`)) return;
    setGroupBusy(true);
    try {
      await api(`/api/admin/permission-groups/${g.id}/`, { method: 'DELETE' });
      toast.success('Permission group deleted.');
      if (editingGroup !== 'new' && editingGroup?.id === g.id) setEditingGroup(null);
      reloadGroups();
      reloadUsers();
      await refreshPermissions();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setGroupBusy(false);
    }
  };

  const selectedResourceMeta = resourceMap.get(ruleForm.resource);

  const createDirectRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const body: Record<string, unknown> = {
      resource: ruleForm.resource,
      can_view: ruleForm.can_view,
      can_create: selectedResourceMeta?.allowed_actions.includes('create') ? ruleForm.can_create : false,
      can_update: selectedResourceMeta?.allowed_actions.includes('update') ? ruleForm.can_update : false,
      can_delete: selectedResourceMeta?.allowed_actions.includes('delete') ? ruleForm.can_delete : false
    };
    if (ruleForm.targetType === 'user') {
      if (!ruleForm.userId) return toast.error('Select a user.');
      body.user = Number(ruleForm.userId);
    } else {
      if (!ruleForm.groupId) return toast.error('Select a group.');
      body.group = Number(ruleForm.groupId);
    }

    setRuleBusy(true);
    try {
      await api('/api/admin/resource-permissions/', { method: 'POST', body });
      toast.success('Permission rule added.');
      reloadRules();
      reloadUsers();
      await refreshPermissions();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRuleBusy(false);
    }
  };

  const toggleDirectRule = async (rule: ResourcePermissionRule, field: 'can_view' | 'can_create' | 'can_update' | 'can_delete') => {
    if (!rule.id) return;
    const action = field.replace('can_', '') as CrudAction;
    const meta = resourceMap.get(rule.resource);
    if (meta && !meta.allowed_actions.includes(action)) return;
    setRuleBusy(true);
    try {
      await api(`/api/admin/resource-permissions/${rule.id}/`, {
        method: 'PATCH',
        body: { [field]: !rule[field] }
      });
      reloadRules();
      reloadUsers();
      await refreshPermissions();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRuleBusy(false);
    }
  };

  const deleteDirectRule = async (rule: ResourcePermissionRule) => {
    if (!rule.id) return;
    if (!window.confirm(`Revoke ${rule.resource} rule?`)) return;
    setRuleBusy(true);
    try {
      await api(`/api/admin/resource-permissions/${rule.id}/`, { method: 'DELETE' });
      toast.success('Permission rule revoked.');
      reloadRules();
      reloadUsers();
      await refreshPermissions();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRuleBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Users, Groups &amp; Permissions</h2>
          <p className="text-sm text-muted">Create staff accounts, assign role templates, or grant granular CRUD permissions per resource.</p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-2xl bg-surface p-1 text-xs font-semibold sm:rounded-full" role="tablist" aria-label="Access control views">
          {([
            { id: 'users', label: 'Users' },
            { id: 'groups', label: 'Permission Groups' },
            { id: 'rules', label: 'Direct Rules' }
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-full px-3.5 py-2 transition-colors ${tab === t.id ? 'bg-ink text-white' : 'hover:bg-white'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {catalog?.ethical_rules && (
        <div className="rounded-2xl border border-line bg-surface/60 p-4 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-ink">
            <ShieldCheckIcon className="h-4 w-4 text-brand" aria-hidden="true" /> Universal ethical guardrails (enforced for all roles incl. Admin)
          </p>
          <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-muted sm:grid-cols-2">
            {Object.entries(catalog.ethical_rules).map(([k, msg]) => (
              <li key={k}><strong className="text-ink">{humanize(k)}:</strong> {msg}</li>
            ))}
          </ul>
        </div>
      )}

      {catalogLoading ? (
        <Spinner />
      ) : catalogError ? (
        <ErrorState message={catalogError} onRetry={reloadCatalog} />
      ) : tab === 'users' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1.4fr)_180px_150px] lg:w-auto lg:flex-1">
              <form
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  setUserFilters((f) => ({ ...f, search: searchInput.trim() }));
                  setUserPage(1);
                }}
                className="flex items-center gap-2 rounded-xl border border-line px-3 focus-within:border-ink">
                <SearchIcon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <input
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
                  placeholder="Email, name, phone…"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </form>
              <select
                className="input"
                value={userFilters.role}
                onChange={(e) => {
                  setUserFilters((f) => ({ ...f, role: e.target.value }));
                  setUserPage(1);
                }}
                aria-label="Filter by role">
                <option value="">All roles</option>
                {ROLE_OPTIONS.map((r) => (
                  <option key={r.value} value={r.value}>{r.label}</option>
                ))}
              </select>
              <select
                className="input"
                value={userFilters.is_active}
                onChange={(e) => {
                  setUserFilters((f) => ({ ...f, is_active: e.target.value }));
                  setUserPage(1);
                }}
                aria-label="Filter by active status">
                <option value="">All statuses</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
            <button type="button" onClick={startNewUser} className="btn-primary !px-4 !py-2.5 !text-sm">
              <PlusIcon className="h-4 w-4" aria-hidden="true" /> Create user
            </button>
          </div>

          {editingUser !== null && (
            <form onSubmit={saveUser} className="space-y-4 rounded-2xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold">{editingUser === 'new' ? 'Create new user' : `Edit ${editingUser.email}`}</h3>
                <button type="button" onClick={() => setEditingUser(null)} className="text-xs font-semibold underline">Cancel</button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="label" htmlFor="u-email">Email *</label>
                  <input id="u-email" type="email" required className="input" value={userForm.email} onChange={(e) => setUserForm((f) => ({ ...f, email: e.target.value }))} />
                </div>
                <div>
                  <label className="label" htmlFor="u-fn">First name *</label>
                  <input id="u-fn" required className="input" value={userForm.first_name} onChange={(e) => setUserForm((f) => ({ ...f, first_name: e.target.value }))} />
                </div>
                <div>
                  <label className="label" htmlFor="u-ln">Last name *</label>
                  <input id="u-ln" required className="input" value={userForm.last_name} onChange={(e) => setUserForm((f) => ({ ...f, last_name: e.target.value }))} />
                </div>
                <div>
                  <label className="label" htmlFor="u-phone">Phone *</label>
                  <input id="u-phone" required className="input" placeholder="+94771234567" value={userForm.phone_number} onChange={(e) => setUserForm((f) => ({ ...f, phone_number: e.target.value }))} />
                </div>
                <div>
                  <label className="label" htmlFor="u-pw">
                    Password {editingUser === 'new' ? '*' : '(optional reset)'}
                  </label>
                  <input
                    id="u-pw"
                    type="password"
                    minLength={8}
                    required={editingUser === 'new'}
                    className="input"
                    value={userForm.password}
                    onChange={(e) => setUserForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder={editingUser === 'new' ? 'Min 8 characters' : 'Leave blank to keep'}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="u-role">Role *</label>
                  <select id="u-role" className="input" value={userForm.role} onChange={(e) => setUserForm((f) => ({ ...f, role: e.target.value as Role }))}>
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-muted">{ROLE_OPTIONS.find((r) => r.value === userForm.role)?.desc}</p>
                </div>
              </div>

              {groups.length > 0 && (
                <div>
                  <p className="label">Permission groups</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {groups.map((g) => {
                      const checked = userForm.group_ids.includes(g.id);
                      return (
                        <label key={g.id} className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${checked ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={checked}
                            onChange={() =>
                              setUserForm((f) => ({
                                ...f,
                                group_ids: checked ? f.group_ids.filter((id) => id !== g.id) : [...f.group_ids, g.id]
                              }))
                            }
                          />
                          {g.name}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {currentUser?.is_superuser && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-ink"
                    checked={userForm.is_superuser}
                    onChange={(e) => setUserForm((f) => ({ ...f, is_superuser: e.target.checked }))}
                  />
                  <span>Grant superuser status</span>
                </label>
              )}

              {editingUser !== 'new' && editingUser.effective_permissions && (
                <div className="rounded-xl border border-line bg-white p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Effective permissions (read-only snapshot)</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {Object.entries(editingUser.effective_permissions).map(([res, flags]) => {
                      const actions = (['view', 'create', 'update', 'delete'] as CrudAction[]).filter((a) => flags[a]);
                      if (actions.length === 0) return null;
                      return (
                        <span key={res} className="rounded-full bg-surface px-2.5 py-1 text-[11px] font-medium">
                          {humanize(res)}: {actions.map((a) => a[0].toUpperCase()).join('/')}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button type="submit" className="btn-primary !px-5 !py-2.5 !text-sm" disabled={userBusy}>
                  {userBusy ? 'Saving…' : editingUser === 'new' ? 'Create user' : 'Save user'}
                </button>
                <button type="button" className="btn-outline !px-5 !py-2.5 !text-sm" onClick={() => setEditingUser(null)}>Cancel</button>
              </div>
            </form>
          )}

          {usersLoading ? (
            <Spinner />
          ) : usersError ? (
            <ErrorState message={usersError} onRetry={reloadUsers} />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-line bg-white">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th scope="col" className="px-4 py-3 font-semibold">User</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Groups</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Last login</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{u.first_name} {u.last_name}</p>
                        <p className="break-all text-xs text-muted">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={u.role} />
                        {u.is_superuser && <span className="ml-1.5 text-[10px] font-semibold uppercase text-muted">Superuser</span>}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">
                        {u.permission_groups?.length ? u.permission_groups.map((g) => g.name).join(', ') : '—'}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={u.is_active ? 'ACTIVE' : 'INACTIVE'} /></td>
                      <td className="px-4 py-3 text-xs text-muted">{u.last_login ? formatDate(u.last_login, true) : 'Never'}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button type="button" onClick={() => startEditUser(u)} className="text-xs font-semibold underline underline-offset-2">Edit</button>
                          <button
                            type="button"
                            disabled={userBusy || u.id === currentUser?.id}
                            onClick={() => toggleUserActive(u)}
                            className={`text-xs font-semibold underline underline-offset-2 disabled:opacity-40 ${u.is_active ? 'text-sale' : 'text-eco'}`}>
                            {u.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager page={userPage} total={usersData?.count ?? 0} pageSize={PAGE_SIZE} onChange={setUserPage} />
          <p className="text-xs text-muted">Users can never be deleted for audit integrity — deactivate accounts to revoke access.</p>
        </div>
      ) : tab === 'groups' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">Bundle reusable resource permissions and assign staff members.</p>
            <button type="button" onClick={startNewGroup} className="btn-primary !px-4 !py-2.5 !text-sm">
              <PlusIcon className="h-4 w-4" aria-hidden="true" /> New group
            </button>
          </div>

          {editingGroup !== null && catalog && (
            <form onSubmit={saveGroup} className="space-y-5 rounded-2xl border border-line bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold">{editingGroup === 'new' ? 'Create permission group' : `Edit ${editingGroup.name}`}</h3>
                <button type="button" onClick={() => setEditingGroup(null)} className="text-xs font-semibold underline">Cancel</button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="g-name">Group name *</label>
                  <input id="g-name" required className="input" value={groupForm.name} onChange={(e) => setGroupForm((f) => ({ ...f, name: e.target.value }))} />
                </div>
                <div>
                  <label className="label" htmlFor="g-desc">Description</label>
                  <input id="g-desc" className="input" value={groupForm.description} onChange={(e) => setGroupForm((f) => ({ ...f, description: e.target.value }))} />
                </div>
              </div>

              <div>
                <p className="label">Resource CRUD matrix</p>
                <div className="mt-2 overflow-x-auto rounded-xl border border-line bg-white">
                  <table className="w-full min-w-[540px] text-sm">
                    <thead>
                      <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-muted">
                        <th className="px-4 py-2.5 font-semibold">Resource</th>
                        <th className="px-3 py-2.5 text-center font-semibold">View</th>
                        <th className="px-3 py-2.5 text-center font-semibold">Create</th>
                        <th className="px-3 py-2.5 text-center font-semibold">Update</th>
                        <th className="px-3 py-2.5 text-center font-semibold">Delete</th>
                        <th className="px-4 py-2.5 font-semibold">Policy</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {catalog.resources.map((res) => {
                        const flags = groupForm.rules[res.code] ?? { view: false, create: false, update: false, delete: false };
                        return (
                          <tr key={res.code}>
                            <td className="px-4 py-2.5 font-medium">{res.label}</td>
                            {(['view', 'create', 'update', 'delete'] as CrudAction[]).map((action) => {
                              const allowed = res.allowed_actions.includes(action);
                              return (
                                <td key={action} className="px-3 py-2.5 text-center">
                                  <input
                                    type="checkbox"
                                    className="h-4 w-4 accent-ink disabled:cursor-not-allowed disabled:opacity-30"
                                    disabled={!allowed}
                                    checked={allowed && flags[action]}
                                    onChange={() => toggleGroupRule(res.code, action, res.allowed_actions)}
                                    aria-label={`${res.label} ${action}`}
                                  />
                                </td>
                              );
                            })}
                            <td className="px-4 py-2.5 text-xs text-muted">
                              {res.read_only ? 'Read-only' : !res.deletable ? 'No delete' : 'Full CRUD'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {allUsers.length > 0 && (
                <div>
                  <p className="label">Members</p>
                  <div className="mt-2 flex max-h-44 flex-wrap gap-2 overflow-y-auto rounded-xl border border-line bg-white p-3">
                    {allUsers.filter((u) => u.role !== 'CUSTOMER' || u.is_superuser || groupForm.member_ids.includes(u.id)).map((u) => {
                      const checked = groupForm.member_ids.includes(u.id);
                      return (
                        <label key={u.id} className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${checked ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink'}`}>
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={checked}
                            onChange={() =>
                              setGroupForm((f) => ({
                                ...f,
                                member_ids: checked ? f.member_ids.filter((id) => id !== u.id) : [...f.member_ids, u.id]
                              }))
                            }
                          />
                          {u.email}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button type="submit" className="btn-primary !px-5 !py-2.5 !text-sm" disabled={groupBusy}>
                  {groupBusy ? 'Saving…' : 'Save group'}
                </button>
                <button type="button" className="btn-outline !px-5 !py-2.5 !text-sm" onClick={() => setEditingGroup(null)}>Cancel</button>
              </div>
            </form>
          )}

          {groupsLoading ? (
            <Spinner />
          ) : groupsError ? (
            <ErrorState message={groupsError} onRetry={reloadGroups} />
          ) : groups.length === 0 ? (
            <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">No permission groups created yet.</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {groups.map((g) => (
                <div key={g.id} className="flex flex-col rounded-2xl border border-line bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-semibold">{g.name}</h3>
                      {g.description && <p className="mt-0.5 text-sm text-muted">{g.description}</p>}
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-xs font-medium">
                      <UsersIcon className="h-3.5 w-3.5" aria-hidden="true" /> {g.members_summary?.length ?? g.member_ids?.length ?? 0}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(g.permissions ?? []).map((p) => {
                      const acts = [
                        p.can_view && 'V',
                        p.can_create && 'C',
                        p.can_update && 'U',
                        p.can_delete && 'D'
                      ].filter(Boolean);
                      if (acts.length === 0) return null;
                      return (
                        <span key={p.resource} className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium">
                          {humanize(p.resource)}: {acts.join('/')}
                        </span>
                      );
                    })}
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-3 pt-4 text-xs font-semibold">
                    <button type="button" onClick={() => startEditGroup(g)} className="underline underline-offset-2">Edit</button>
                    <button type="button" disabled={groupBusy} onClick={() => deleteGroup(g)} className="inline-flex items-center gap-1 text-sale underline underline-offset-2">
                      <Trash2Icon className="h-3.5 w-3.5" aria-hidden="true" /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <form onSubmit={createDirectRule} className="space-y-4 rounded-2xl border border-line bg-surface p-5">
            <h3 className="font-semibold">Assign direct permission rule</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <select
                className="input"
                value={ruleForm.targetType}
                onChange={(e) => setRuleForm((f) => ({ ...f, targetType: e.target.value as 'user' | 'group' }))}
                aria-label="Target type">
                <option value="user">Single user</option>
                <option value="group">Permission group</option>
              </select>
              {ruleForm.targetType === 'user' ? (
                <select className="input" value={ruleForm.userId} onChange={(e) => setRuleForm((f) => ({ ...f, userId: e.target.value }))} aria-label="User">
                  <option value="">Select user…</option>
                  {allUsers.map((u) => (
                    <option key={u.id} value={String(u.id)}>{u.email} ({u.role})</option>
                  ))}
                </select>
              ) : (
                <select className="input" value={ruleForm.groupId} onChange={(e) => setRuleForm((f) => ({ ...f, groupId: e.target.value }))} aria-label="Group">
                  <option value="">Select group…</option>
                  {groups.map((g) => (
                    <option key={g.id} value={String(g.id)}>{g.name}</option>
                  ))}
                </select>
              )}
              <select
                className="input"
                value={ruleForm.resource}
                onChange={(e) => setRuleForm((f) => ({ ...f, resource: e.target.value as ResourceCode }))}
                aria-label="Resource">
                {(catalog?.resources ?? []).map((r) => (
                  <option key={r.code} value={r.code}>{r.label}</option>
                ))}
              </select>
              <button type="submit" className="btn-primary !px-4 !py-2.5 !text-sm" disabled={ruleBusy}>
                {ruleBusy ? 'Saving…' : 'Add rule'}
              </button>
            </div>
            <div className="flex flex-wrap gap-4 text-sm">
              {([
                { key: 'can_view', action: 'view', label: 'View' },
                { key: 'can_create', action: 'create', label: 'Create' },
                { key: 'can_update', action: 'update', label: 'Update' },
                { key: 'can_delete', action: 'delete', label: 'Delete' }
              ] as const).map(({ key, action, label }) => {
                const allowed = selectedResourceMeta?.allowed_actions.includes(action) ?? false;
                return (
                  <label key={key} className={`flex items-center gap-2 ${allowed ? '' : 'opacity-40'}`}>
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-ink"
                      disabled={!allowed}
                      checked={allowed && ruleForm[key]}
                      onChange={(e) => setRuleForm((f) => ({ ...f, [key]: e.target.checked }))}
                    />
                    {label}
                  </label>
                );
              })}
            </div>
          </form>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              className="input"
              value={ruleFilters.user}
              onChange={(e) => {
                setRuleFilters((f) => ({ ...f, user: e.target.value }));
                setRulePage(1);
              }}
              aria-label="Filter rules by user">
              <option value="">All users</option>
              {allUsers.map((u) => (
                <option key={u.id} value={String(u.id)}>{u.email}</option>
              ))}
            </select>
            <select
              className="input"
              value={ruleFilters.group}
              onChange={(e) => {
                setRuleFilters((f) => ({ ...f, group: e.target.value }));
                setRulePage(1);
              }}
              aria-label="Filter rules by group">
              <option value="">All groups</option>
              {groups.map((g) => (
                <option key={g.id} value={String(g.id)}>{g.name}</option>
              ))}
            </select>
            <select
              className="input"
              value={ruleFilters.resource}
              onChange={(e) => {
                setRuleFilters((f) => ({ ...f, resource: e.target.value }));
                setRulePage(1);
              }}
              aria-label="Filter rules by resource">
              <option value="">All resources</option>
              {(catalog?.resources ?? []).map((r) => (
                <option key={r.code} value={r.code}>{r.label}</option>
              ))}
            </select>
          </div>

          {rulesLoading ? (
            <Spinner />
          ) : rulesError ? (
            <ErrorState message={rulesError} onRetry={reloadRules} />
          ) : directRules.length === 0 ? (
            <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">No direct permission rules found.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-line bg-white">
              <table className="w-full min-w-[680px] text-sm">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th className="px-4 py-3 font-semibold">Target</th>
                    <th className="px-4 py-3 font-semibold">Resource</th>
                    <th className="px-3 py-3 text-center font-semibold">V</th>
                    <th className="px-3 py-3 text-center font-semibold">C</th>
                    <th className="px-3 py-3 text-center font-semibold">U</th>
                    <th className="px-3 py-3 text-center font-semibold">D</th>
                    <th className="px-4 py-3 text-right font-semibold">Revoke</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {directRules.map((rule) => {
                    const meta = resourceMap.get(rule.resource);
                    return (
                      <tr key={rule.id}>
                        <td className="px-4 py-3">
                          {rule.user ? (
                            <span><span className="text-xs text-muted">User:</span> {userEmailById.get(rule.user) ?? `#${rule.user}`}</span>
                          ) : rule.group ? (
                            <span><span className="text-xs text-muted">Group:</span> {groupNameById.get(rule.group) ?? `#${rule.group}`}</span>
                          ) : '—'}
                        </td>
                        <td className="px-4 py-3 font-medium">{meta?.label ?? humanize(rule.resource)}</td>
                        {(['can_view', 'can_create', 'can_update', 'can_delete'] as const).map((field) => {
                          const action = field.replace('can_', '') as CrudAction;
                          const allowed = meta?.allowed_actions.includes(action) ?? false;
                          return (
                            <td key={field} className="px-3 py-3 text-center">
                              <input
                                type="checkbox"
                                className="h-4 w-4 accent-ink disabled:cursor-not-allowed disabled:opacity-30"
                                disabled={!allowed || ruleBusy}
                                checked={allowed && rule[field]}
                                onChange={() => toggleDirectRule(rule, field)}
                                aria-label={`${rule.resource} ${action}`}
                              />
                            </td>
                          );
                        })}
                        <td className="px-4 py-3 text-right">
                          <button type="button" disabled={ruleBusy} onClick={() => deleteDirectRule(rule)} className="text-xs font-semibold text-sale underline underline-offset-2">
                            Revoke
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <Pager page={rulePage} total={rulesData?.count ?? 0} pageSize={PAGE_SIZE} onChange={setRulePage} />
        </div>
      )}
    </div>
  );
}
