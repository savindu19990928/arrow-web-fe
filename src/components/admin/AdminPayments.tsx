import React, { useEffect, useState } from 'react';
import { ExternalLinkIcon, RotateCcwIcon, SearchIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api, asList } from '../../utils/api';
import { errorMessage } from '../../utils/apiError';
import { formatDate, formatLKR, humanize } from '../../utils/format';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../contexts/AuthContext';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import { StatusBadge } from '../ui/StatusBadge';
import { Pager } from '../ui/Pager';
import type { AdminPayment, OnlinePaymentSettings, Paginated } from '../../types/api';

const PAGE_SIZE = 20;

export function AdminPayments() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [filters, setFilters] = useState({ payment_method: '', status: '', submitted: '', search: '' });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const {
    data: onlineSettings,
    reload: reloadSettings
  } = useApi(() => api<OnlinePaymentSettings>('/api/admin/payments/online-settings/'));
  const [settingsForm, setSettingsForm] = useState<OnlinePaymentSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);

  const [refundTarget, setRefundTarget] = useState<AdminPayment | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundDesc, setRefundDesc] = useState('');
  const [refunding, setRefunding] = useState(false);

  useEffect(() => {
    if (onlineSettings) setSettingsForm(onlineSettings);
  }, [onlineSettings]);

  const { data, loading, error, reload } = useApi(
    () => api<Paginated<AdminPayment>>('/api/admin/payments/', { query: { ...filters, ordering: '-created_at', page, page_size: PAGE_SIZE } }),
    [filters.payment_method, filters.status, filters.submitted, filters.search, page]
  );
  const rows = asList(data);

  const setFilter = (k: keyof typeof filters, v: string) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };

  const saveOnlineSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm || !isAdmin) return;
    setSavingSettings(true);
    try {
      await api('/api/admin/payments/online-settings/', { method: 'PUT', body: settingsForm });
      toast.success('Online payment settings updated.');
      reloadSettings();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingSettings(false);
    }
  };

  const openRefund = (payment: AdminPayment) => {
    setRefundTarget(payment);
    setRefundAmount('');
    setRefundDesc('');
  };

  const submitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    setRefunding(true);
    try {
      const trimmedAmount = refundAmount.trim();
      await api(`/api/admin/payments/${refundTarget.id}/refund/`, {
        method: 'POST',
        body: {
          description: refundDesc.trim(),
          ...(trimmedAmount ? { amount: trimmedAmount } : {})
        }
      });
      toast.success(`Refund submitted for ${refundTarget.order_number}.`);
      setRefundTarget(null);
      setRefundAmount('');
      setRefundDesc('');
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRefunding(false);
    }
  };

  return (
    <div>
      {settingsForm &&
      <form onSubmit={saveOnlineSettings} className="mb-6 rounded-2xl border border-line bg-surface/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold">Online Payment Settings</h2>
              <p className="text-xs text-muted">
                {isAdmin ? 'Control online gateways globally or individually. Bank transfer remains available.' : 'Read-only view. Only administrators can modify online payment availability.'}
              </p>
            </div>
            {isAdmin &&
          <button type="submit" className="btn-primary py-2 text-xs" disabled={savingSettings}>
                {savingSettings ? 'Saving…' : 'Save settings'}
              </button>
          }
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {([
            { key: 'enabled', label: 'Enable Online Payments (Master)' },
            { key: 'payhere_enabled', label: 'PayHere' },
            { key: 'koko_enabled', label: 'Koko' },
            { key: 'mintpay_enabled', label: 'Mintpay' }] as const).map((item) =>
          <label key={item.key} className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-2.5 text-sm">
                <input
              type="checkbox"
              className="h-4 w-4 accent-ink"
              checked={settingsForm[item.key]}
              disabled={!isAdmin}
              onChange={(e) => setSettingsForm((s) => s ? { ...s, [item.key]: e.target.checked } : s)}
            />
                <span className="font-medium">{item.label}</span>
              </label>
          )}
          </div>
        </form>
      }

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            setFilter('search', search.trim());
          }}
          className="flex items-center gap-2 rounded-xl border border-line px-3 focus-within:border-ink sm:col-span-2 lg:col-span-1">
          
          <SearchIcon className="h-4 w-4 text-muted" aria-hidden="true" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order, bank ref or transaction ID" className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none" aria-label="Search payments" />
        </form>
        <select className="input" value={filters.payment_method} onChange={(e) => setFilter('payment_method', e.target.value)} aria-label="Method">
          <option value="">All methods</option>
          {['PAYHERE', 'BANK_TRANSFER', 'KOKO', 'MINTPAY', 'CARD_ONLINE'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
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

      {refundTarget &&
      <form onSubmit={submitRefund} className="mt-5 rounded-2xl border border-ink/20 bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold">Refund PayHere payment · <span className="font-mono">{refundTarget.order_number}</span></h3>
              <p className="text-xs text-muted">
                Remaining refundable balance:{' '}
                <strong className="text-ink">
                  {formatLKR(Math.max(0, parseFloat(refundTarget.amount) - parseFloat(refundTarget.refunded_amount ?? '0')))}
                </strong>
                . Leave amount blank for a full remaining refund.
              </p>
            </div>
            <button type="button" className="text-xs font-semibold underline" onClick={() => setRefundTarget(null)}>Cancel</button>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-[180px_1fr_auto]">
            <input
              className="input"
              type="number"
              min="0.01"
              step="0.01"
              max={Math.max(0, parseFloat(refundTarget.amount) - parseFloat(refundTarget.refunded_amount ?? '0'))}
              placeholder="Amount (optional)"
              aria-label="Partial refund amount"
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
            />
            <input
              className="input"
              required
              maxLength={255}
              placeholder="Reason for refund (sent to PayHere)"
              aria-label="Refund description"
              value={refundDesc}
              onChange={(e) => setRefundDesc(e.target.value)}
            />
            <button type="submit" className="btn-primary" disabled={refunding}>
              {refunding ? 'Refunding…' : 'Issue refund'}
            </button>
          </div>
        </form>
      }

      <div className="mt-6">
        {loading ?
        <Spinner /> :
        error ?
        <ErrorState message={error} onRetry={reload} /> :
        rows.length === 0 ?
        <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">No payments match these filters.</p> :

        <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-ink text-left">
                  <th scope="col" className="py-3 font-semibold">Order</th>
                  <th scope="col" className="py-3 font-semibold">Method</th>
                  <th scope="col" className="py-3 font-semibold">Reference</th>
                  <th scope="col" className="py-3 font-semibold">Status</th>
                  <th scope="col" className="py-3 font-semibold">Verified</th>
                  <th scope="col" className="py-3 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((p) => {
              const refunded = parseFloat(p.refunded_amount ?? '0');
              const remaining = parseFloat(p.amount) - refunded;
              const canRefund = isAdmin && (p.payment_method === 'PAYHERE' || p.payment_method === 'CARD_ONLINE') && p.status === 'SUCCESSFUL' && remaining > 0;
              return (
                <tr key={p.id}>
                    <td className="py-3">
                      <p className="font-mono font-semibold">{p.order_number}</p>
                      <p className="text-xs text-muted">#{p.id} · {formatDate(p.created_at)}</p>
                    </td>
                    <td className="py-3">{humanize(p.payment_method)}</td>
                    <td className="py-3">
                      <p className="font-mono text-xs">{p.customer_bank_reference ?? p.transaction_id ?? '—'}</p>
                      {p.bank_slip_image &&
                    <a href={p.bank_slip_image} target="_blank" rel="noreferrer" className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold underline underline-offset-2">
                          View slip <ExternalLinkIcon className="h-3 w-3" aria-hidden="true" />
                        </a>
                    }
                    </td>
                    <td className="py-3"><StatusBadge status={p.status} /></td>
                    <td className="py-3 text-xs text-muted">{p.is_verified ? `${p.verified_by_email ?? 'Staff'} · ${p.verified_at ? formatDate(p.verified_at) : ''}` : '—'}</td>
                    <td className="py-3 text-right">
                      <p className="font-semibold">{formatLKR(p.amount)}</p>
                      {refunded > 0 && <p className="text-xs text-muted">Refunded: {formatLKR(refunded)}</p>}
                      {canRefund &&
                    <button
                      type="button"
                      onClick={() => openRefund(p)}
                      className="mt-1 inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-0.5 text-xs font-semibold hover:border-ink">
                          <RotateCcwIcon className="h-3 w-3" aria-hidden="true" /> Refund
                        </button>
                    }
                    </td>
                  </tr>);
            })}
              </tbody>
            </table>
          </div>
        }
        <Pager page={page} total={data?.count ?? 0} pageSize={PAGE_SIZE} onChange={setPage} />
      </div>
    </div>);

}