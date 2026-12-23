import type { ReactNode } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router-dom';
import {
  BarChart3Icon,
  BellIcon,
  BoxesIcon,
  CreditCardIcon,
  FolderTreeIcon,
  LayoutDashboardIcon,
  MessageSquareIcon,
  PackageIcon,
  PercentIcon,
  ReceiptIcon,
  SettingsIcon,
  ShieldAlertIcon,
  ShoppingBagIcon,
  TagIcon,
  TicketIcon,
  UndoIcon,
  UsersIcon
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSeo } from '../hooks/useSeo';
import { Spinner } from '../components/ui/Spinner';
import { StatusBadge } from '../components/ui/StatusBadge';
import { AdminOverview } from '../components/admin/AdminOverview';
import { AdminOrders } from '../components/admin/AdminOrders';
import { AdminVerifications } from '../components/admin/AdminVerifications';
import { AdminPayments } from '../components/admin/AdminPayments';
import { AdminCancellations } from '../components/admin/AdminCancellations';
import { AdminInventory } from '../components/admin/AdminInventory';
import { AdminReports } from '../components/admin/AdminReports';
import { AdminProducts } from '../components/admin/AdminProducts';
import { AdminCategories } from '../components/admin/AdminCategories';
import { AdminBrands } from '../components/admin/AdminBrands';
import { AdminCoupons } from '../components/admin/AdminCoupons';
import { AdminPromotions } from '../components/admin/AdminPromotions';
import { AdminReviews } from '../components/admin/AdminReviews';
import { AdminNotifications } from '../components/admin/AdminNotifications';
import { AdminUsers } from '../components/admin/AdminUsers';
import { AdminSettings } from '../components/admin/AdminSettings';

type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  allowed: boolean;
  group: string;
};

function RequirePerm({ allowed, children }: { allowed: boolean; children: ReactNode }) {
  if (!allowed) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface p-10 text-center">
        <ShieldAlertIcon className="h-8 w-8 text-muted" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-bold">Access restricted</h2>
        <p className="mt-1 max-w-md text-sm text-muted">
          Your account does not have permission to view this section. Contact an administrator if you need access.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}

export function Admin() {
  useSeo({ title: 'Admin Panel — Arrow Ventures', robots: 'noindex, nofollow' });
  const { user, loading, isStaff, isAdmin, adminPermissions, permissionsLoading, can } = useAuth();

  if (loading || (isStaff && permissionsLoading)) return <Spinner label="Loading workspace…" className="min-h-[50vh]" />;
  if (!user) return <Navigate to="/login?next=/admin" replace />;
  if (!isStaff) return <Navigate to="/account" replace />;

  const allowOverview = can('reports', 'view');
  const allowProducts = can('products', 'view');
  const allowCategories = can('categories', 'view');
  const allowBrands = can('brands', 'view');
  const allowInventory = can('stock', 'view');
  const allowOrders = can('orders', 'view');
  const allowPayments = can('payments', 'view');
  const allowPromotions = can('promotions', 'view');
  const allowCoupons = can('coupons', 'view');
  const allowReviews = can('reviews', 'view');
  const allowNotifications = can('notifications', 'view');
  const allowReports = can('reports', 'view') || can('stock_reports', 'view');
  const allowSettings = isAdmin || can('payments', 'view') || can('orders', 'view');

  const navItems: NavItem[] = [
    { group: 'Overview', to: '', label: 'Overview', icon: LayoutDashboardIcon, allowed: allowOverview },
    { group: 'Catalog', to: 'products', label: 'Products', icon: ShoppingBagIcon, allowed: allowProducts },
    { group: 'Catalog', to: 'categories', label: 'Categories', icon: FolderTreeIcon, allowed: allowCategories },
    { group: 'Catalog', to: 'brands', label: 'Brands', icon: TagIcon, allowed: allowBrands },
    { group: 'Operations', to: 'inventory', label: 'Inventory', icon: BoxesIcon, allowed: allowInventory },
    { group: 'Operations', to: 'orders', label: 'Orders', icon: PackageIcon, allowed: allowOrders },
    { group: 'Operations', to: 'cancellations', label: 'Returns & Cancels', icon: UndoIcon, allowed: allowOrders },
    { group: 'Operations', to: 'verifications', label: 'Bank Verifications', icon: ReceiptIcon, allowed: allowPayments },
    { group: 'Operations', to: 'payments', label: 'Payments', icon: CreditCardIcon, allowed: allowPayments },
    { group: 'Marketing', to: 'promotions', label: 'Promotions', icon: PercentIcon, allowed: allowPromotions },
    { group: 'Marketing', to: 'coupons', label: 'Coupons', icon: TicketIcon, allowed: allowCoupons },
    { group: 'Marketing', to: 'reviews', label: 'Reviews', icon: MessageSquareIcon, allowed: allowReviews },
    { group: 'Insights', to: 'reports', label: 'Reports', icon: BarChart3Icon, allowed: allowReports },
    { group: 'Insights', to: 'notifications', label: 'Notifications', icon: BellIcon, allowed: allowNotifications },
    { group: 'Admin', to: 'users', label: 'Users & Roles', icon: UsersIcon, allowed: isAdmin },
    { group: 'Admin', to: 'settings', label: 'Settings', icon: SettingsIcon, allowed: allowSettings }
  ].filter((item) => item.allowed);

  const grouped = navItems.reduce<Map<string, NavItem[]>>((map, item) => {
    map.set(item.group, [...(map.get(item.group) ?? []), item]);
    return map;
  }, new Map());

  const firstAllowed = navItems[0]?.to ?? null;

  return (
    <div className="mx-auto max-w-site px-4 py-8 md:px-6 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div className="min-w-0">
          <p className="text-sm text-muted">Store management</p>
          <h1 className="headline mt-1 break-words text-3xl sm:text-4xl md:text-5xl">Admin Dashboard</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="truncate font-semibold">{user.email}</span>
          <StatusBadge status={user.role} />
          {adminPermissions?.groups?.map((g) => (
            <span key={g.id} className="rounded-full bg-surface px-2.5 py-0.5 font-medium text-ink-700">
              {g.name}
            </span>
          ))}
        </div>
      </div>

      {navItems.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-line bg-surface p-10 text-center">
          <ShieldAlertIcon className="mx-auto h-8 w-8 text-muted" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold">No permissions assigned yet</h2>
          <p className="mt-1 text-sm text-muted">Your staff account is active, but no resources or report permissions have been assigned. Contact an administrator.</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[230px_minmax(0,1fr)]">
          <aside className="min-w-0" aria-label="Admin navigation">
            {/* Mobile horizontal scrollable pill nav */}
            <nav className="no-scrollbar flex gap-1.5 overflow-x-auto pb-2 lg:hidden">
              {navItems.map((t) => (
                <NavLink
                  key={t.to || 'overview'}
                  to={t.to ? `/admin/${t.to}` : '/admin'}
                  end={t.to === ''}
                  className={({ isActive }) =>
                    `flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                      isActive ? 'bg-ink text-white' : 'bg-surface text-ink hover:bg-line'
                    }`
                  }>
                  <t.icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.label}
                </NavLink>
              ))}
            </nav>

            {/* Desktop grouped sidebar */}
            <nav className="hidden space-y-5 lg:sticky lg:top-20 lg:block">
              {Array.from(grouped.entries()).map(([groupName, items]) => (
                <div key={groupName}>
                  <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">{groupName}</p>
                  <ul className="mt-1.5 space-y-0.5">
                    {items.map((t) => (
                      <li key={t.to || 'overview'}>
                        <NavLink
                          to={t.to ? `/admin/${t.to}` : '/admin'}
                          end={t.to === ''}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                              isActive ? 'bg-ink text-white font-semibold' : 'text-ink-700 hover:bg-surface hover:text-ink'
                            }`
                          }>
                          <t.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span className="truncate">{t.label}</span>
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </aside>

          <div className="min-w-0">
            <Routes>
              <Route
                index
                element={
                  allowOverview ? (
                    <AdminOverview />
                  ) : firstAllowed ? (
                    <Navigate to={`/admin/${firstAllowed}`} replace />
                  ) : (
                    <RequirePerm allowed={false}><span /></RequirePerm>
                  )
                }
              />
              <Route path="products" element={<RequirePerm allowed={allowProducts}><AdminProducts /></RequirePerm>} />
              <Route path="categories" element={<RequirePerm allowed={allowCategories}><AdminCategories /></RequirePerm>} />
              <Route path="brands" element={<RequirePerm allowed={allowBrands}><AdminBrands /></RequirePerm>} />
              <Route path="inventory" element={<RequirePerm allowed={allowInventory}><AdminInventory /></RequirePerm>} />
              <Route path="orders" element={<RequirePerm allowed={allowOrders}><AdminOrders /></RequirePerm>} />
              <Route path="cancellations" element={<RequirePerm allowed={allowOrders}><AdminCancellations /></RequirePerm>} />
              <Route path="verifications" element={<RequirePerm allowed={allowPayments}><AdminVerifications /></RequirePerm>} />
              <Route path="payments" element={<RequirePerm allowed={allowPayments}><AdminPayments /></RequirePerm>} />
              <Route path="promotions" element={<RequirePerm allowed={allowPromotions}><AdminPromotions /></RequirePerm>} />
              <Route path="coupons" element={<RequirePerm allowed={allowCoupons}><AdminCoupons /></RequirePerm>} />
              <Route path="reviews" element={<RequirePerm allowed={allowReviews}><AdminReviews /></RequirePerm>} />
              <Route path="reports" element={<RequirePerm allowed={allowReports}><AdminReports /></RequirePerm>} />
              <Route path="notifications" element={<RequirePerm allowed={allowNotifications}><AdminNotifications /></RequirePerm>} />
              <Route path="users" element={<RequirePerm allowed={isAdmin}><AdminUsers /></RequirePerm>} />
              <Route path="settings" element={<RequirePerm allowed={allowSettings}><AdminSettings /></RequirePerm>} />
              <Route path="bank-details" element={<RequirePerm allowed={allowSettings}><AdminSettings /></RequirePerm>} />
              <Route path="*" element={<Navigate to={firstAllowed ? `/admin/${firstAllowed}` : '/admin'} replace />} />
            </Routes>
          </div>
        </div>
      )}
    </div>
  );
}
