import { useState } from 'react';
import { CalendarClockIcon, PlusIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api, asList } from '../../utils/api';
import { errorMessage } from '../../utils/apiError';
import { formatDate, formatLKR } from '../../utils/format';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../contexts/AuthContext';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import { StatusBadge } from '../ui/StatusBadge';
import { Pager } from '../ui/Pager';
import type { AdminCoupon, Paginated } from '../../types/api';

const PAGE_SIZE = 20;

function toLocalInput(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toIso(local: string): string {
  return local ? new Date(local).toISOString() : '';
}

export function AdminCoupons() {
  const { can } = useAuth();
  const canCreate = can('coupons', 'create');
  const canUpdate = can('coupons', 'update');

  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminCoupon | 'new' | null>(null);
  const [scheduling, setScheduling] = useState<AdminCoupon | null>(null);
  const [schedForm, setSchedForm] = useState({ valid_from: '', valid_until: '', auto_disable: true, is_active: true });
  const [form, setForm] = useState({
    code: '',
    discount_type: 'PERCENTAGE' as 'PERCENTAGE' | 'FIXED_AMOUNT',
    discount_value: '',
    min_order_amount: '',
    max_discount_amount: '',
    valid_from: '',
    valid_until: '',
    usage_limit: '',
    auto_disable: true,
    is_active: true
  });
  const [busy, setBusy] = useState(false);

  const { data, loading, error, reload } = useApi(
    () => api<Paginated<AdminCoupon> | AdminCoupon[]>('/api/admin/promotions/coupons/', { query: { page, page_size: PAGE_SIZE } }),
    [page]
  );
  const coupons = asList(data);
  const total = Array.isArray(data) ? data.length : data?.count ?? coupons.length;

  const startNew = () => {
    setScheduling(null);
    setEditing('new');
    const now = new Date();
    const end = new Date(now.getTime() + 30 * 86400_000);
    setForm({
      code: '',
      discount_type: 'PERCENTAGE',
      discount_value: '',
      min_order_amount: '',
      max_discount_amount: '',
      valid_from: toLocalInput(now.toISOString()),
      valid_until: toLocalInput(end.toISOString()),
      usage_limit: '',
      auto_disable: true,
      is_active: true
    });
  };

  const startEdit = (c: AdminCoupon) => {
    setScheduling(null);
    setEditing(c);
    setForm({
      code: c.code,
      discount_type: c.discount_type,
      discount_value: c.discount_value,
      min_order_amount: c.min_order_amount ?? '',
      max_discount_amount: c.max_discount_amount ?? '',
      valid_from: toLocalInput(c.valid_from),
      valid_until: toLocalInput(c.valid_until),
      usage_limit: c.usage_limit ? String(c.usage_limit) : '',
      auto_disable: c.auto_disable !== false,
      is_active: c.is_active
    });
  };

  const startSchedule = (c: AdminCoupon) => {
    setEditing(null);
    setScheduling(c);
    setSchedForm({
      valid_from: toLocalInput(c.valid_from),
      valid_until: toLocalInput(c.valid_until),
      auto_disable: c.auto_disable !== false,
      is_active: true
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body: Record<string, unknown> = {
        code: form.code.trim().toUpperCase(),
        discount_type: form.discount_type,
        discount_value: form.discount_value.trim(),
        min_order_amount: form.min_order_amount.trim() || null,
        max_discount_amount: form.max_discount_amount.trim() || null,
        valid_from: toIso(form.valid_from),
        valid_until: toIso(form.valid_until),
        usage_limit: form.usage_limit.trim() ? Number(form.usage_limit) : null,
        auto_disable: form.auto_disable,
        is_active: form.is_active
      };
      if (editing === 'new') {
        await api('/api/admin/promotions/coupons/', { method: 'POST', body });
        toast.success('Coupon created.');
      } else if (editing) {
        await api(`/api/admin/promotions/coupons/${editing.id}/`, { method: 'PATCH', body });
        toast.success('Coupon updated.');
      }
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submitSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduling) return;
    setBusy(true);
    try {
      await api(`/api/admin/promotions/coupons/${scheduling.id}/schedule/`, {
        method: 'POST',
        body: {
          valid_from: toIso(schedForm.valid_from),
          valid_until: toIso(schedForm.valid_until),
          auto_disable: schedForm.auto_disable,
          is_active: schedForm.is_active
        }
      });
      toast.success(`Schedule saved for ${scheduling.code}.`);
      setScheduling(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (c: AdminCoupon) => {
    const action = c.is_active ? 'disable' : 'enable';
    setBusy(true);
    try {
      await api(`/api/admin/promotions/coupons/${c.id}/${action}/`, { method: 'POST' });
      toast.success(`Coupon ${c.is_active ? 'disabled' : 'enabled'}.`);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Coupons</h2>
          <p className="text-sm text-muted">Schedule discounts with automatic expiry disabling. Coupons can be disabled, never deleted.</p>
        </div>
        {canCreate && (
          <button type="button" onClick={startNew} className="btn-primary !px-4 !py-2.5 !text-sm">
            <PlusIcon className="h-4 w-4" aria-hidden="true" /> New coupon
          </button>
        )}
      </div>

      {editing !== null && (editing === 'new' ? canCreate : canUpdate) && (
        <form onSubmit={save} className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold">{editing === 'new' ? 'Create coupon' : `Edit ${editing.code}`}</h3>
            <button type="button" onClick={() => setEditing(null)} className="text-xs font-semibold underline">Cancel</button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label" htmlFor="cp-code">Code *</label>
              <input id="cp-code" required className="input font-mono uppercase" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="ARROW10" />
            </div>
            <div>
              <label className="label" htmlFor="cp-type">Discount type *</label>
              <select id="cp-type" className="input" value={form.discount_type} onChange={(e) => setForm((f) => ({ ...f, discount_type: e.target.value as 'PERCENTAGE' | 'FIXED_AMOUNT' }))}>
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED_AMOUNT">Fixed Amount (LKR)</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="cp-val">Discount value *</label>
              <input id="cp-val" required type="number" min="0.01" step="0.01" className="input" value={form.discount_value} onChange={(e) => setForm((f) => ({ ...f, discount_value: e.target.value }))} />
            </div>
            <div>
              <label className="label" htmlFor="cp-min">Min order amount (LKR)</label>
              <input id="cp-min" type="number" min="0" step="0.01" className="input" value={form.min_order_amount} onChange={(e) => setForm((f) => ({ ...f, min_order_amount: e.target.value }))} />
            </div>
            <div>
              <label className="label" htmlFor="cp-max">Max discount amount (LKR)</label>
              <input id="cp-max" type="number" min="0" step="0.01" className="input" value={form.max_discount_amount} onChange={(e) => setForm((f) => ({ ...f, max_discount_amount: e.target.value }))} />
            </div>
            <div>
              <label className="label" htmlFor="cp-lim">Usage limit</label>
              <input id="cp-lim" type="number" min="1" className="input" placeholder="Unlimited" value={form.usage_limit} onChange={(e) => setForm((f) => ({ ...f, usage_limit: e.target.value }))} />
            </div>
            <div>
              <label className="label" htmlFor="cp-from">Valid from *</label>
              <input id="cp-from" required type="datetime-local" className="input" value={form.valid_from} onChange={(e) => setForm((f) => ({ ...f, valid_from: e.target.value }))} />
            </div>
            <div>
              <label className="label" htmlFor="cp-to">Valid until *</label>
              <input id="cp-to" required type="datetime-local" className="input" value={form.valid_until} onChange={(e) => setForm((f) => ({ ...f, valid_until: e.target.value }))} />
            </div>
          </div>
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-ink" checked={form.auto_disable} onChange={(e) => setForm((f) => ({ ...f, auto_disable: e.target.checked }))} />
              Auto-disable when expired or usage limit reached
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-ink" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
              Active
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary !px-5 !py-2.5 !text-sm" disabled={busy}>{busy ? 'Saving…' : 'Save coupon'}</button>
            <button type="button" className="btn-outline !px-5 !py-2.5 !text-sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      {scheduling && canUpdate && (
        <form onSubmit={submitSchedule} className="space-y-4 rounded-2xl border border-ink/20 bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-semibold">
              <CalendarClockIcon className="h-4 w-4" aria-hidden="true" /> Schedule coupon · <span className="font-mono">{scheduling.code}</span>
            </h3>
            <button type="button" onClick={() => setScheduling(null)} className="text-xs font-semibold underline">Cancel</button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="cs-from">Valid from *</label>
              <input id="cs-from" required type="datetime-local" className="input" value={schedForm.valid_from} onChange={(e) => setSchedForm((f) => ({ ...f, valid_from: e.target.value }))} />
            </div>
            <div>
              <label className="label" htmlFor="cs-to">Valid until *</label>
              <input id="cs-to" required type="datetime-local" className="input" value={schedForm.valid_until} onChange={(e) => setSchedForm((f) => ({ ...f, valid_until: e.target.value }))} />
            </div>
          </div>
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-ink" checked={schedForm.auto_disable} onChange={(e) => setSchedForm((f) => ({ ...f, auto_disable: e.target.checked }))} />
              Auto-disable on expiry
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-ink" checked={schedForm.is_active} onChange={(e) => setSchedForm((f) => ({ ...f, is_active: e.target.checked }))} />
              Enable during window
            </label>
          </div>
          <button type="submit" className="btn-primary !px-5 !py-2 !text-sm" disabled={busy}>{busy ? 'Saving…' : 'Save schedule'}</button>
        </form>
      )}

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : coupons.length === 0 ? (
        <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">No coupons created yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[780px] text-sm">
            <thead>
              <tr className="border-b border-ink text-left">
                <th className="px-4 py-3 font-semibold">Code</th>
                <th className="px-4 py-3 font-semibold">Discount</th>
                <th className="px-4 py-3 font-semibold">Usage</th>
                <th className="px-4 py-3 font-semibold">Window</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold">{c.code}</p>
                    {c.auto_disable && <p className="text-[11px] text-muted">Auto-disable on</p>}
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {c.discount_type === 'PERCENTAGE' ? `${parseFloat(c.discount_value)}%` : formatLKR(c.discount_value)}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {c.usage_count} / {c.usage_limit ?? '∞'}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {formatDate(c.valid_from)} → {formatDate(c.valid_until)}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={c.scheduled_status ?? (c.is_active ? 'ACTIVE' : 'DISABLED')} /></td>
                  <td className="px-4 py-3 text-right">
                    {canUpdate && (
                      <div className="inline-flex flex-wrap items-center justify-end gap-3">
                        <button type="button" onClick={() => startSchedule(c)} className="text-xs font-semibold underline underline-offset-2">Schedule</button>
                        <button type="button" onClick={() => startEdit(c)} className="text-xs font-semibold underline underline-offset-2">Edit</button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => toggle(c)}
                          className={`text-xs font-semibold underline underline-offset-2 ${c.is_active ? 'text-sale' : 'text-eco'}`}>
                          {c.is_active ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!Array.isArray(data) && <Pager page={page} total={total} pageSize={PAGE_SIZE} onChange={setPage} />}
    </div>
  );
}
