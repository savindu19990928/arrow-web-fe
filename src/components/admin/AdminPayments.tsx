import React, { useState } from 'react';
import { DownloadIcon, LandmarkIcon, RotateCcwIcon, SearchIcon, ShieldCheckIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api, asList, downloadBankSlip } from '../../utils/api';
import { errorMessage } from '../../utils/apiError';
import { formatDate, formatLKR, humanize } from '../../utils/format';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../contexts/AuthContext';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import { StatusBadge } from '../ui/StatusBadge';
import { Pager } from '../ui/Pager';
import type { AdminPayment, Paginated } from '../../types/api';

const PAGE_SIZE = 20;

export function AdminPayments() {
  const { isAdmin } = useAuth();
  const [filters, setFilters] = useState({ payment_method: '', status: '', submitted: '', search: '' });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [refundTarget, setRefundTarget] = useState<{ payment: AdminPayment; mode: 'online' | 'manual' } | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundDesc, setRefundDesc] = useState('');
  const [bankRef, setBankRef] = useState('');
  const [refunding, setRefunding] = useState(false);

  const [expandedRefunds, setExpandedRefunds] = useState<number | null>(null);

  const { data, loading, error, reload } = useApi(
    () => api<Paginated<AdminPayment>>('/api/admin/payments/', { query: { ...filters, ordering: '-created_at', page, page_size: PAGE_SIZE } }),
    [filters.payment_method, filters.status, filters.submitted, filters.search, page]
  );
  const rows = asList(data);

  const setFilter = (k: keyof typeof filters, v: string) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };

  const openRefund = (payment: AdminPayment, mode: 'online' | 'manual') => {
    setRefundTarget({ payment, mode });
    setRefundAmount('');
    setRefundDesc('');
    setBankRef('');
  };

  const submitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget || !isAdmin) return;
    setRefunding(true);
    try {
      const { payment, mode } = refundTarget;
      const trimmedAmount = refundAmount.trim();
      const endpoint = mode === 'online'
        ? `/api/admin/payments/${payment.id}/refund/`
        : `/api/admin/payments/${payment.id}/manual-refund/`;

      await api(endpoint, {
        method: 'POST',
        body: {
          description: refundDesc.trim(),
          ...(trimmedAmount ? { amount: trimmedAmount } : {}),
          ...(mode === 'manual' && bankRef.trim() ? { bank_reference: bankRef.trim() } : {})
        }
      });
      toast.success(`${mode === 'online' ? 'Online PayHere refund' : 'Manual bank refund'} recorded for ${payment.order_number}.`);
      setRefundTarget(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRefunding(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold">Payments Ledger</h2>
        <p className="mt-1 flex items-start gap-2 text-xs text-muted">
          <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          <span>Payment records are strictly view-only for ethical &amp; audit reasons — they cannot be created, edited, or deleted even by Admins.</span>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            setFilter('search', search.trim());
          }}
          className="flex items-center gap-2 rounded-xl border border-line px-3 focus-within:border-ink sm:col-span-2 lg:col-span-1">
          <SearchIcon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order, bank ref or transaction ID" className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none" aria-label="Search payments" />
        </form>
        <select className="input" value={filters.payment_method} onChange={(e) => setFilter('payment_method', e.target.value)} aria-label="Method">
          <option value="">All methods</option>
          {['PAYHERE', 'BANK_TRANSFER', 'CARD_ONLINE'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
        </select>
        <select className="input" value={filters.status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Status">
          <option value="">All statuses</option>
          {['PENDING', 'SUCCESSFUL', 'FAILED', 'CANCELLED', 'REFUNDED', 'CHARGEDBACK'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
        </select>
        <select className="input" value={filters.submitted} onChange={(e) => setFilter('submitted', e.target.value)} aria-label="Slip submitted">
          <option value="">Any slip state</option>
          <option value="true">Slip uploaded</option>
          <option value="false">Awaiting slip</option>
        </select>
      </div>

      {refundTarget && isAdmin && (
        <form onSubmit={submitRefund} className="rounded-2xl border border-ink/20 bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold">
                {refundTarget.mode === 'online' ? 'Online PayHere refund' : 'Manual bank transfer refund'} · <span className="font-mono">{refundTarget.payment.order_number}</span>
              </h3>
              <p className="text-xs text-muted">
                Remaining refundable balance:{' '}
                <strong className="text-ink">
                  {formatLKR(Math.max(0, parseFloat(refundTarget.payment.amount) - parseFloat(refundTarget.payment.refunded_amount ?? '0')))}
                </strong>
                . Leave amount blank for full remaining refund.
              </p>
            </div>
            <button type="button" className="text-xs font-semibold underline" onClick={() => setRefundTarget(null)}>Cancel</button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              className="input"
              type="number"
              min="0.01"
              step="0.01"
              max={Math.max(0, parseFloat(refundTarget.payment.amount) - parseFloat(refundTarget.payment.refunded_amount ?? '0'))}
              placeholder="Amount (optional)"
              aria-label="Refund amount"
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
            />
            {refundTarget.mode === 'manual' && (
              <input
                className="input font-mono"
                placeholder="Bank transfer reference"
                aria-label="Bank transfer reference"
                value={bankRef}
                onChange={(e) => setBankRef(e.target.value)}
              />
            )}
            <input
              className={`input ${refundTarget.mode === 'online' ? 'lg:col-span-2' : ''}`}
              required
              maxLength={255}
              placeholder="Reason for refund"
              aria-label="Refund description"
              value={refundDesc}
              onChange={(e) => setRefundDesc(e.target.value)}
            />
            <button type="submit" className="btn-primary !px-4 !py-2 !text-sm" disabled={refunding}>
              {refunding ? 'Submitting…' : 'Issue refund'}
            </button>
          </div>
        </form>
      )}

      <div>
        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : rows.length === 0 ? (
          <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">No payments match these filters.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-ink text-left">
                  <th scope="col" className="px-4 py-3 font-semibold">Order</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Method</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Reference</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Verified</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((p) => {
                  const refunded = parseFloat(p.refunded_amount ?? '0');
                  const remaining = parseFloat(p.amount) - refunded;
                  const canOnlineRefund =
                    isAdmin &&
                    (p.payment_method === 'PAYHERE' || p.payment_method === 'CARD_ONLINE') &&
                    p.status === 'SUCCESSFUL' &&
                    remaining > 0;
                  const canManualRefund = isAdmin && p.status === 'SUCCESSFUL' && remaining > 0;
                  const hasRefunds = Boolean(p.refunds && p.refunds.length > 0);
                  return (
                    <React.Fragment key={p.id}>
                      <tr>
                        <td className="px-4 py-3">
                          <p className="font-mono font-semibold">{p.order_number}</p>
                          <p className="text-xs text-muted">#{p.id} · {formatDate(p.created_at, true)}</p>
                        </td>
                        <td className="px-4 py-3">{humanize(p.payment_method)}</td>
                        <td className="px-4 py-3">
                          <p className="break-all font-mono text-xs">{p.customer_bank_reference ?? p.transaction_id ?? '—'}</p>
                          {p.bank_slip_image && (
                            <button
                              type="button"
                              onClick={() => downloadBankSlip(p.id, `bank-slip-${p.order_number}`).catch((err) => toast.error(errorMessage(err)))}
                              className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-2">
                              Download slip <DownloadIcon className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                        <td className="px-4 py-3 text-xs text-muted">
                          {p.is_verified ? `${p.verified_by_email ?? 'Staff'} · ${p.verified_at ? formatDate(p.verified_at) : ''}` : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <p className="font-semibold">{formatLKR(p.amount)}</p>
                          {refunded > 0 && <p className="text-xs text-muted">Refunded: {formatLKR(refunded)}</p>}
                          <div className="mt-1 flex flex-wrap justify-end gap-1.5">
                            {hasRefunds && (
                              <button
                                type="button"
                                onClick={() => setExpandedRefunds(expandedRefunds === p.id ? null : p.id)}
                                className="rounded-full border border-line px-2.5 py-0.5 text-[11px] font-semibold hover:border-ink">
                                {expandedRefunds === p.id ? 'Hide refunds' : `Refunds (${p.refunds?.length ?? 0})`}
                              </button>
                            )}
                            {canOnlineRefund && (
                              <button
                                type="button"
                                onClick={() => openRefund(p, 'online')}
                                className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-0.5 text-[11px] font-semibold hover:border-ink">
                                <RotateCcwIcon className="h-3 w-3" aria-hidden="true" /> PayHere refund
                              </button>
                            )}
                            {canManualRefund && (
                              <button
                                type="button"
                                onClick={() => openRefund(p, 'manual')}
                                className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-0.5 text-[11px] font-semibold hover:border-ink">
                                <LandmarkIcon className="h-3 w-3" aria-hidden="true" /> Manual refund
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {expandedRefunds === p.id && p.refunds && (
                        <tr>
                          <td colSpan={6} className="bg-surface/60 px-4 py-3">
                            <p className="text-xs font-semibold">Refund history (read-only)</p>
                            <ul className="mt-2 divide-y divide-line text-xs">
                              {p.refunds.map((rf) => (
                                <li key={rf.id} className="flex flex-wrap items-start justify-between gap-2 py-2">
                                  <div className="min-w-0">
                                    <p className="font-semibold">{formatLKR(rf.amount)} · <StatusBadge status={rf.status} /></p>
                                    <p className="text-muted">{rf.description}</p>
                                    {rf.error_message && <p className="text-sale">Error: {rf.error_message}</p>}
                                  </div>
                                  <div className="text-right text-muted">
                                    <p className="font-mono">{rf.gateway_refund_id ?? '—'}</p>
                                    <p>{rf.initiated_by_email ?? '—'} · {formatDate(rf.created_at, true)}</p>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={page} total={data?.count ?? 0} pageSize={PAGE_SIZE} onChange={setPage} />
      </div>
    </div>
  );
}
