import { useState } from 'react';
import { BadgeCheckIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { api, asList } from '../../utils/api';
import { errorMessage } from '../../utils/apiError';
import { formatDate } from '../../utils/format';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../contexts/AuthContext';
import { RatingStars } from '../ui/RatingStars';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import { Pager } from '../ui/Pager';
import type { Paginated, Review } from '../../types/api';

const PAGE_SIZE = 20;

export function AdminReviews() {
  const { can } = useAuth();
  const canUpdate = can('reviews', 'update');
  const canDelete = can('reviews', 'delete');

  const [filters, setFilters] = useState({ status: '', rating: '', verified_purchase: '' });
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Review | null>(null);
  const [form, setForm] = useState({ rating: 5, title: '', review_text: '' });
  const [busy, setBusy] = useState(false);

  const { data, loading, error, reload } = useApi(
    () =>
      api<Paginated<Review>>('/api/admin/reviews/', {
        query: {
          status: filters.status || undefined,
          rating: filters.rating || undefined,
          verified_purchase: filters.verified_purchase || undefined,
          ordering: '-created_at',
          page,
          page_size: PAGE_SIZE
        }
      }),
    [filters.status, filters.rating, filters.verified_purchase, page]
  );

  const reviews = asList(data);

  const setFilter = (k: keyof typeof filters, v: string) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };

  const openEdit = (r: Review) => {
    setEditing(r);
    setForm({ rating: r.rating, title: r.title, review_text: r.review_text });
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await api(`/api/admin/reviews/${editing.id}/`, {
        method: 'PATCH',
        body: { rating: Number(form.rating), title: form.title, review_text: form.review_text }
      });
      toast.success('Review updated.');
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (r: Review) => {
    if (!window.confirm(`Delete review #${r.id} by ${r.user_name}?`)) return;
    setBusy(true);
    try {
      await api(`/api/admin/reviews/${r.id}/`, { method: 'DELETE' });
      toast.success('Review deleted.');
      if (editing?.id === r.id) setEditing(null);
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
          <h2 className="text-xl font-bold">Product Reviews</h2>
          <p className="text-sm text-muted">Moderate customer reviews by status, rating, or verified purchase.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <select className="input" value={filters.status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <select className="input" value={filters.rating} onChange={(e) => setFilter('rating', e.target.value)} aria-label="Filter by rating">
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((r) => (
            <option key={r} value={String(r)}>{r} Star{r > 1 ? 's' : ''}</option>
          ))}
        </select>
        <select className="input" value={filters.verified_purchase} onChange={(e) => setFilter('verified_purchase', e.target.value)} aria-label="Filter by verified purchase">
          <option value="">Any purchase status</option>
          <option value="true">Verified purchase only</option>
          <option value="false">Unverified only</option>
        </select>
      </div>

      {editing && canUpdate && (
        <form onSubmit={saveEdit} className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Edit review #{editing.id} by {editing.user_name}</h3>
            <button type="button" onClick={() => setEditing(null)} className="text-xs font-semibold underline">Cancel</button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[140px_minmax(0,1fr)]">
            <div>
              <label className="label" htmlFor="adm-rv-rating">Rating</label>
              <select id="adm-rv-rating" className="input" value={form.rating} onChange={(e) => setForm((f) => ({ ...f, rating: Number(e.target.value) }))}>
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>{r} Star{r > 1 ? 's' : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="adm-rv-title">Title</label>
              <input id="adm-rv-title" className="input" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="adm-rv-text">Review text</label>
              <textarea id="adm-rv-text" className="input min-h-[90px]" required value={form.review_text} onChange={(e) => setForm((f) => ({ ...f, review_text: e.target.value }))} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary !px-5 !py-2 !text-sm" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
            <button type="button" className="btn-outline !px-5 !py-2 !text-sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : reviews.length === 0 ? (
        <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">No reviews match these filters.</p>
      ) : (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
          {reviews.map((r) => (
            <li key={r.id} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <RatingStars rating={r.rating} />
                    <span className="break-words font-semibold">{r.title || 'Untitled review'}</span>
                    <span className="text-xs text-muted">Product #{r.product}</span>
                  </div>
                  <p className="mt-2 break-words text-sm leading-relaxed text-ink-700">{r.review_text}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span className="font-medium text-ink">{r.user_name}</span>
                    {r.verified_purchase && (
                      <span className="inline-flex items-center gap-1 text-eco">
                        <BadgeCheckIcon className="h-3.5 w-3.5" aria-hidden="true" /> Verified purchase
                      </span>
                    )}
                    <span>· {formatDate(r.created_at, true)}</span>
                  </p>
                </div>
                {(canUpdate || canDelete) && (
                  <div className="flex shrink-0 items-center gap-2">
                    {canUpdate && (
                      <button type="button" onClick={() => openEdit(r)} className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-semibold hover:border-ink">
                        <PencilIcon className="h-3.5 w-3.5" aria-hidden="true" /> Edit
                      </button>
                    )}
                    {canDelete && (
                      <button type="button" disabled={busy} onClick={() => remove(r)} className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-sale hover:border-sale">
                        <Trash2Icon className="h-3.5 w-3.5" aria-hidden="true" /> Delete
                      </button>
                    )}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Pager page={page} total={data?.count ?? 0} pageSize={PAGE_SIZE} onChange={setPage} />
    </div>
  );
}
