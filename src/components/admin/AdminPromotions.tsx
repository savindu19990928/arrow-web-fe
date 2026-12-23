import { useState } from 'react';
import { CalendarClockIcon, PlusIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api, asList } from '../../utils/api';
import { errorMessage } from '../../utils/apiError';
import { formatDate } from '../../utils/format';
import { cleanSeoAeoPayload, emptySeoAeo, extractSeoAeo, slugify } from '../../utils/seoAeo';
import type { SeoAeoFormState } from '../../utils/seoAeo';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../contexts/AuthContext';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import { StatusBadge } from '../ui/StatusBadge';
import { Pager } from '../ui/Pager';
import { SeoAeoFields } from './SeoAeoFields';
import type { AdminCampaign, Paginated } from '../../types/api';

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

export function AdminPromotions() {
  const { can } = useAuth();
  const canCreate = can('promotions', 'create');
  const canUpdate = can('promotions', 'update');

  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<AdminCampaign | 'new' | null>(null);
  const [scheduling, setScheduling] = useState<AdminCampaign | null>(null);
  const [schedForm, setSchedForm] = useState({ start_date: '', end_date: '', auto_disable: true, is_active: true });
  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    discount_percentage: '0',
    start_date: '',
    end_date: '',
    auto_disable: true,
    is_active: true
  });
  const [seo, setSeo] = useState<SeoAeoFormState>(emptySeoAeo());
  const [busy, setBusy] = useState(false);

  const { data, loading, error, reload } = useApi(
    () => api<Paginated<AdminCampaign> | AdminCampaign[]>('/api/admin/promotions/campaigns/', { query: { page, page_size: PAGE_SIZE } }),
    [page]
  );
  const campaigns = asList(data);
  const total = Array.isArray(data) ? data.length : data?.count ?? campaigns.length;

  const startNew = () => {
    setScheduling(null);
    setEditing('new');
    const now = new Date();
    const end = new Date(now.getTime() + 14 * 86400_000);
    setForm({
      title: '',
      slug: '',
      description: '',
      discount_percentage: '10',
      start_date: toLocalInput(now.toISOString()),
      end_date: toLocalInput(end.toISOString()),
      auto_disable: true,
      is_active: true
    });
    setSeo(emptySeoAeo());
  };

  const startEdit = (c: AdminCampaign) => {
    setScheduling(null);
    setEditing(c);
    setForm({
      title: c.title,
      slug: c.slug,
      description: c.description ?? '',
      discount_percentage: c.discount_percentage,
      start_date: toLocalInput(c.start_date),
      end_date: toLocalInput(c.end_date),
      auto_disable: c.auto_disable !== false,
      is_active: c.is_active
    });
    setSeo(extractSeoAeo(c));
  };

  const startSchedule = (c: AdminCampaign) => {
    setEditing(null);
    setScheduling(c);
    setSchedForm({
      start_date: toLocalInput(c.start_date),
      end_date: toLocalInput(c.end_date),
      auto_disable: c.auto_disable !== false,
      is_active: true
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = {
        title: form.title.trim(),
        slug: form.slug.trim() || slugify(form.title),
        description: form.description.trim(),
        discount_percentage: form.discount_percentage.trim(),
        start_date: toIso(form.start_date),
        end_date: toIso(form.end_date),
        auto_disable: form.auto_disable,
        is_active: form.is_active,
        ...cleanSeoAeoPayload(seo)
      };
      if (editing === 'new') {
        await api('/api/admin/promotions/campaigns/', { method: 'POST', body });
        toast.success('Campaign created.');
      } else if (editing) {
        await api(`/api/admin/promotions/campaigns/${editing.id}/`, { method: 'PATCH', body });
        toast.success('Campaign updated.');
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
      await api(`/api/admin/promotions/campaigns/${scheduling.id}/schedule/`, {
        method: 'POST',
        body: {
          start_date: toIso(schedForm.start_date),
          end_date: toIso(schedForm.end_date),
          auto_disable: schedForm.auto_disable,
          is_active: schedForm.is_active
        }
      });
      toast.success(`Schedule saved for ${scheduling.title}.`);
      setScheduling(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (c: AdminCampaign) => {
    const action = c.is_active ? 'disable' : 'enable';
    setBusy(true);
    try {
      await api(`/api/admin/promotions/campaigns/${c.id}/${action}/`, { method: 'POST' });
      toast.success(`Campaign ${c.is_active ? 'disabled' : 'enabled'}.`);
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
          <h2 className="text-xl font-bold">Promotion Campaigns</h2>
          <p className="text-sm text-muted">Schedule seasonal campaigns with auto-disable and SaleEvent SEO/AEO. Campaigns can be disabled, never deleted.</p>
        </div>
        {canCreate && (
          <button type="button" onClick={startNew} className="btn-primary !px-4 !py-2.5 !text-sm">
            <PlusIcon className="h-4 w-4" aria-hidden="true" /> New campaign
          </button>
        )}
      </div>

      {editing !== null && (editing === 'new' ? canCreate : canUpdate) && (
        <form onSubmit={save} className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold">{editing === 'new' ? 'Create campaign' : `Edit ${editing.title}`}</h3>
            <button type="button" onClick={() => setEditing(null)} className="text-xs font-semibold underline">Cancel</button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="pr-title">Title *</label>
              <input
                id="pr-title"
                required
                className="input"
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((f) => ({ ...f, title, slug: editing === 'new' && (!f.slug || f.slug === slugify(f.title)) ? slugify(title) : f.slug }));
                }}
              />
            </div>
            <div>
              <label className="label" htmlFor="pr-slug">Slug</label>
              <input id="pr-slug" className="input font-mono text-sm" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />
            </div>
            <div>
              <label className="label" htmlFor="pr-pct">Discount percentage *</label>
              <input id="pr-pct" required type="number" min="0" max="100" step="0.01" className="input" value={form.discount_percentage} onChange={(e) => setForm((f) => ({ ...f, discount_percentage: e.target.value }))} />
            </div>
            <div />
            <div>
              <label className="label" htmlFor="pr-start">Start date *</label>
              <input id="pr-start" required type="datetime-local" className="input" value={form.start_date} onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))} />
            </div>
            <div>
              <label className="label" htmlFor="pr-end">End date *</label>
              <input id="pr-end" required type="datetime-local" className="input" value={form.end_date} onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="pr-desc">Description</label>
              <textarea id="pr-desc" className="input min-h-[80px]" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
          </div>
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-ink" checked={form.auto_disable} onChange={(e) => setForm((f) => ({ ...f, auto_disable: e.target.checked }))} />
              Auto-disable when campaign ends
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-ink" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
              Active
            </label>
          </div>
          <p className="text-xs text-muted">Note: Upload campaign banner images in Django Admin (/admin/).</p>
          <SeoAeoFields value={seo} onChange={setSeo} computedSeo={editing === 'new' ? null : editing.seo} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary !px-5 !py-2.5 !text-sm" disabled={busy}>{busy ? 'Saving…' : 'Save campaign'}</button>
            <button type="button" className="btn-outline !px-5 !py-2.5 !text-sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      {scheduling && canUpdate && (
        <form onSubmit={submitSchedule} className="space-y-4 rounded-2xl border border-ink/20 bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-semibold">
              <CalendarClockIcon className="h-4 w-4" aria-hidden="true" /> Schedule campaign · {scheduling.title}
            </h3>
            <button type="button" onClick={() => setScheduling(null)} className="text-xs font-semibold underline">Cancel</button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="ps-start">Start date *</label>
              <input id="ps-start" required type="datetime-local" className="input" value={schedForm.start_date} onChange={(e) => setSchedForm((f) => ({ ...f, start_date: e.target.value }))} />
            </div>
            <div>
              <label className="label" htmlFor="ps-end">End date *</label>
              <input id="ps-end" required type="datetime-local" className="input" value={schedForm.end_date} onChange={(e) => setSchedForm((f) => ({ ...f, end_date: e.target.value }))} />
            </div>
          </div>
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="h-4 w-4 accent-ink" checked={schedForm.auto_disable} onChange={(e) => setSchedForm((f) => ({ ...f, auto_disable: e.target.checked }))} />
              Auto-disable on end date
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
      ) : campaigns.length === 0 ? (
        <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">No campaigns created yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[780px] text-sm">
            <thead>
              <tr className="border-b border-ink text-left">
                <th className="px-4 py-3 font-semibold">Campaign</th>
                <th className="px-4 py-3 font-semibold">Discount</th>
                <th className="px-4 py-3 font-semibold">Window</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {campaigns.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{c.title}</p>
                    <p className="font-mono text-xs text-muted">{c.slug}{c.auto_disable ? ' · Auto-disable' : ''}</p>
                  </td>
                  <td className="px-4 py-3 font-medium">{parseFloat(c.discount_percentage)}%</td>
                  <td className="px-4 py-3 text-xs text-muted">
                    {formatDate(c.start_date)} → {formatDate(c.end_date)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.scheduled_status ?? (c.is_live ? 'ACTIVE' : c.is_active ? 'SCHEDULED' : 'DISABLED')} />
                  </td>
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
