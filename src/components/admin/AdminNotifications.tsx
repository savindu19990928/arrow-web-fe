import { useState } from 'react';
import { AlertTriangleIcon, BellIcon, CheckCheckIcon, CheckIcon, LandmarkIcon, XCircleIcon } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api, asList } from '../../utils/api';
import { errorMessage } from '../../utils/apiError';
import { formatDate, humanize } from '../../utils/format';
import { useApi } from '../../hooks/useApi';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import { Pager } from '../ui/Pager';
import type { AdminNotification, Paginated } from '../../types/api';

const PAGE_SIZE = 20;

const alertIcons: Record<string, LucideIcon> = {
  BANK_PAYMENT_PENDING: LandmarkIcon,
  LOW_STOCK: AlertTriangleIcon,
  CANCELLATION_REQUEST: XCircleIcon
};

export function AdminNotifications() {
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<number | 'all' | null>(null);
  const { data, loading, error, reload } = useApi(
    () => api<Paginated<AdminNotification> | AdminNotification[]>('/api/admin/notifications/', { query: { page, page_size: PAGE_SIZE } }),
    [page]
  );

  const items = asList(data);
  const total = Array.isArray(data) ? data.length : data?.count ?? items.length;
  const hasUnread = items.some((n) => !n.is_read);

  const markRead = async (id: number) => {
    setBusyId(id);
    try {
      await api(`/api/notifications/${id}/mark-read/`, { method: 'POST' });
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const markAllRead = async () => {
    setBusyId('all');
    try {
      await api('/api/notifications/mark-all-read/', { method: 'POST' });
      toast.success('All notifications marked as read.');
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Notifications</h2>
          <p className="text-sm text-muted">Latest store alerts, bank slip submissions, stock warnings, and cancellation requests.</p>
        </div>
        {hasUnread && (
          <button type="button" onClick={markAllRead} disabled={busyId === 'all'} className="btn-outline !px-4 !py-2 !text-xs">
            <CheckCheckIcon className="h-4 w-4" aria-hidden="true" />
            {busyId === 'all' ? 'Updating…' : 'Mark all read'}
          </button>
        )}
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : items.length === 0 ? (
        <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">No notifications yet.</p>
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
          {items.map((n) => {
            const Icon = alertIcons[n.notification_type] ?? BellIcon;
            return (
              <li key={n.id} className={`flex items-start gap-3 p-4 sm:p-5 ${n.is_read ? '' : 'bg-surface/60'}`}>
                <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${n.is_read ? 'bg-surface text-muted' : 'bg-ink text-white'}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className={`break-words text-sm ${n.is_read ? 'font-medium' : 'font-semibold'}`}>{n.title}</p>
                      <p className="mt-0.5 text-xs text-muted">{humanize(n.notification_type)} · {formatDate(n.created_at, true)}</p>
                    </div>
                    {!n.is_read && (
                      <button
                        type="button"
                        disabled={busyId === n.id}
                        onClick={() => markRead(n.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-xs font-semibold hover:border-ink">
                        <CheckIcon className="h-3 w-3" aria-hidden="true" />
                        Mark read
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 break-words text-sm text-ink-700">{n.message}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!Array.isArray(data) && <Pager page={page} total={total} pageSize={PAGE_SIZE} onChange={setPage} />}
    </div>
  );
}
