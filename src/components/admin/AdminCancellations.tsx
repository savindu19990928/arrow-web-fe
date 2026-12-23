import { useState } from 'react';
import { toast } from 'sonner';
import { api, asList } from '../../utils/api';
import { errorMessage } from '../../utils/apiError';
import { formatDate, formatLKR, humanize } from '../../utils/format';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../contexts/AuthContext';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import { StatusBadge } from '../ui/StatusBadge';
import type { CancellationRequest, Paginated, ReportPayload, ReturnRefundRequest } from '../../types/api';

type StatusCount = { status: string; count: number };

export function AdminCancellations() {
  const { isAdmin, can } = useAuth();
  const canViewReport = can('reports', 'view');

  const { data: reportData } = useApi(
    () => api<ReportPayload>('/api/admin/reports/cancellations-refunds/'),
    [],
    canViewReport
  );
  const { data: cancelData, loading: cancelLoading, error: cancelError, reload: reloadCancels } = useApi(
    () => api<Paginated<CancellationRequest> | CancellationRequest[]>('/api/admin/cancellations/')
  );
  const { data: returnData, loading: returnLoading, error: returnError, reload: reloadReturns } = useApi(
    () => api<Paginated<ReturnRefundRequest> | ReturnRefundRequest[]>('/api/admin/returns-refunds/')
  );

  const cancels = asList(cancelData);
  const returns = asList(returnData);

  const [notes, setNotes] = useState<Record<string, string>>({});
  const [returnStatus, setReturnStatus] = useState<Record<number, string>>({});
  const [onlineRefund, setOnlineRefund] = useState<Record<number, boolean>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const decideCancel = async (id: number, action: 'approve' | 'reject') => {
    if (!isAdmin) return;
    setBusyKey(`c-${id}`);
    try {
      await api(`/api/admin/cancellations/${id}/${action}/`, {
        method: 'POST',
        body: action === 'reject' ? { admin_note: notes[`c-${id}`] ?? '' } : undefined
      });
      toast.success(action === 'approve' ? 'Cancellation approved — stock restored.' : 'Cancellation rejected.');
      reloadCancels();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  const resolveReturn = async (req: ReturnRefundRequest) => {
    if (!isAdmin) return;
    const status = returnStatus[req.id] ?? 'APPROVED';
    setBusyKey(`r-${req.id}`);
    try {
      await api(`/api/admin/returns-refunds/${req.id}/resolve/`, {
        method: 'POST',
        body: {
          status,
          admin_note: notes[`r-${req.id}`] ?? '',
          ...(status === 'COMPLETED' && onlineRefund[req.id] ? { process_online_refund: true } : {})
        }
      });
      toast.success(`Return request marked ${humanize(status).toLowerCase()}.`);
      reloadReturns();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  const summary = reportData?.summary ?? {};
  const cancelStats = (reportData?.cancellations_by_status as StatusCount[] | undefined) ?? [];
  const returnStats = (reportData?.returns_by_status as StatusCount[] | undefined) ?? [];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold">Cancellations &amp; Return / Refund Requests</h2>
        <p className="text-sm text-muted">
          {isAdmin
            ? 'Review and resolve customer requests. Approving cancellations atomically restores inventory.'
            : 'Read-only view. Only Administrators can approve/reject cancellations or resolve return/refund requests.'}
        </p>
      </div>

      {canViewReport && reportData && (
        <div className="space-y-4">
          <dl className="grid grid-cols-1 gap-4 rounded-2xl border border-line bg-surface/50 p-5 sm:grid-cols-3">
            <div><dt className="text-xs text-muted">Cancellation requests</dt><dd className="break-words text-3xl font-extrabold">{String(summary.total_cancellation_requests ?? 0)}</dd></div>
            <div><dt className="text-xs text-muted">Return / refund requests</dt><dd className="break-words text-3xl font-extrabold">{String(summary.total_return_refund_requests ?? 0)}</dd></div>
            <div><dt className="text-xs text-muted">Refunded</dt><dd className="break-words text-xl font-extrabold">{formatLKR(Number(summary.total_completed_refund_amount ?? 0))}</dd></div>
          </dl>
          {(cancelStats.length > 0 || returnStats.length > 0) && (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {[{ label: 'Cancellations by status', rows: cancelStats }, { label: 'Returns by status', rows: returnStats }].map((g) => (
                <div key={g.label} className="rounded-2xl border border-line p-4">
                  <h3 className="text-sm font-semibold">{g.label}</h3>
                  {g.rows.length === 0 ? (
                    <p className="mt-2 text-sm text-muted">None yet.</p>
                  ) : (
                    <ul className="mt-2 space-y-2 text-sm">
                      {g.rows.map((r) => (
                        <li key={r.status} className="flex items-center justify-between">
                          <StatusBadge status={r.status} />
                          <span className="font-semibold">{r.count}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="min-w-0 space-y-4">
          <h3 className="text-lg font-bold">Cancellation queue ({cancels.length})</h3>
          {cancelLoading ? (
            <Spinner />
          ) : cancelError ? (
            <ErrorState message={cancelError} onRetry={reloadCancels} />
          ) : cancels.length === 0 ? (
            <p className="rounded-2xl bg-surface p-6 text-sm text-muted">No cancellation requests.</p>
          ) : (
            <ul className="space-y-3">
              {cancels.map((c) => (
                <li key={c.id} className="space-y-3 rounded-2xl border border-line bg-white p-4 text-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono font-semibold">#{c.id} · {c.order_number ?? `Order #${c.order}`}</p>
                      <p className="text-xs text-muted">{formatDate(c.created_at, true)}{c.customer_name ? ` · ${c.customer_name}` : ''}</p>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="break-words text-ink-700">{c.reason}</p>
                  {c.admin_note && <p className="text-xs text-muted">Admin note: {c.admin_note}</p>}
                  {isAdmin && c.status === 'PENDING' && (
                    <div className="space-y-2 border-t border-line pt-3">
                      <input
                        className="input"
                        placeholder="Note (optional / required for reject)"
                        value={notes[`c-${c.id}`] ?? ''}
                        onChange={(e) => setNotes((n) => ({ ...n, [`c-${c.id}`]: e.target.value }))}
                      />
                      <div className="flex flex-wrap gap-2">
                        <button type="button" disabled={busyKey === `c-${c.id}`} onClick={() => decideCancel(c.id, 'approve')} className="btn-primary !px-4 !py-2 !text-xs">Approve</button>
                        <button type="button" disabled={busyKey === `c-${c.id}`} onClick={() => decideCancel(c.id, 'reject')} className="btn-outline !px-4 !py-2 !text-xs">Reject</button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="min-w-0 space-y-4">
          <h3 className="text-lg font-bold">Return &amp; refund queue ({returns.length})</h3>
          {returnLoading ? (
            <Spinner />
          ) : returnError ? (
            <ErrorState message={returnError} onRetry={reloadReturns} />
          ) : returns.length === 0 ? (
            <p className="rounded-2xl bg-surface p-6 text-sm text-muted">No return or refund requests.</p>
          ) : (
            <ul className="space-y-3">
              {returns.map((r) => {
                const selectedStatus = returnStatus[r.id] ?? 'APPROVED';
                return (
                  <li key={r.id} className="space-y-3 rounded-2xl border border-line bg-white p-4 text-sm">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono font-semibold">#{r.id} · {r.order_number ?? `Order #${r.order}`}</p>
                        <p className="text-xs text-muted">{humanize(r.type)} · {formatLKR(r.refund_amount)} · {formatDate(r.created_at, true)}</p>
                      </div>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="break-words text-ink-700">{r.reason}</p>
                    {r.bank_details_for_refund && (
                      <p className="break-words rounded-lg bg-surface p-2 text-xs text-muted">Refund bank details: {r.bank_details_for_refund}</p>
                    )}
                    {r.admin_note && <p className="text-xs text-muted">Admin note: {r.admin_note}</p>}
                    {isAdmin && r.status !== 'COMPLETED' && r.status !== 'REJECTED' && (
                      <div className="space-y-2 border-t border-line pt-3">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <select
                            className="input"
                            value={selectedStatus}
                            onChange={(e) => setReturnStatus((s) => ({ ...s, [r.id]: e.target.value }))}
                            aria-label="Resolution status">
                            <option value="APPROVED">Approve</option>
                            <option value="REJECTED">Reject</option>
                            <option value="COMPLETED">Completed (Refunded)</option>
                          </select>
                          <input
                            className="input"
                            placeholder="Note for customer"
                            value={notes[`r-${r.id}`] ?? ''}
                            onChange={(e) => setNotes((n) => ({ ...n, [`r-${r.id}`]: e.target.value }))}
                          />
                        </div>
                        {selectedStatus === 'COMPLETED' && (
                          <label className="flex items-center gap-2 text-xs">
                            <input
                              type="checkbox"
                              className="h-4 w-4 accent-ink"
                              checked={Boolean(onlineRefund[r.id])}
                              onChange={(e) => setOnlineRefund((m) => ({ ...m, [r.id]: e.target.checked }))}
                            />
                            Process online refund via PayHere Refund API
                          </label>
                        )}
                        <button type="button" disabled={busyKey === `r-${r.id}`} onClick={() => resolveReturn(r)} className="btn-primary !px-4 !py-2 !text-xs">
                          Save resolution
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
