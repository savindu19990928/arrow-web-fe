import { useState } from 'react';
import { ExternalLinkIcon, PlusIcon, SearchIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api, asList } from '../../utils/api';
import { errorMessage } from '../../utils/apiError';
import { cleanSeoAeoPayload, emptySeoAeo, extractSeoAeo, slugify } from '../../utils/seoAeo';
import type { SeoAeoFormState } from '../../utils/seoAeo';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../contexts/AuthContext';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import { StatusBadge } from '../ui/StatusBadge';
import { Pager } from '../ui/Pager';
import { SeoAeoFields } from './SeoAeoFields';
import type { Brand, Paginated } from '../../types/api';

const PAGE_SIZE = 20;

export function AdminBrands() {
  const { can } = useAuth();
  const canCreate = can('brands', 'create');
  const canUpdate = can('brands', 'update');

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Brand | 'new' | null>(null);
  const [form, setForm] = useState({ name: '', slug: '', description: '', website: '', is_active: true });
  const [seo, setSeo] = useState<SeoAeoFormState>(emptySeoAeo());
  const [busy, setBusy] = useState(false);

  const { data, loading, error, reload } = useApi(
    () =>
      api<Paginated<Brand> | Brand[]>('/api/admin/catalog/brands/', {
        query: { search: search || undefined, page, page_size: PAGE_SIZE }
      }),
    [search, page]
  );

  const brands = asList(data);
  const total = Array.isArray(data) ? data.length : data?.count ?? brands.length;

  const startNew = () => {
    setEditing('new');
    setForm({ name: '', slug: '', description: '', website: '', is_active: true });
    setSeo(emptySeoAeo());
  };

  const startEdit = (b: Brand) => {
    setEditing(b);
    setForm({
      name: b.name,
      slug: b.slug,
      description: b.description ?? '',
      website: b.website ?? '',
      is_active: b.is_active !== false
    });
    setSeo(extractSeoAeo(b));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body: Record<string, unknown> = {
        name: form.name.trim(),
        slug: form.slug.trim() || slugify(form.name),
        description: form.description.trim(),
        is_active: form.is_active,
        ...cleanSeoAeoPayload(seo)
      };
      if (form.website.trim()) body.website = form.website.trim();
      if (editing === 'new') {
        await api('/api/admin/catalog/brands/', { method: 'POST', body });
        toast.success('Brand created.');
      } else if (editing) {
        await api(`/api/admin/catalog/brands/${editing.id}/`, { method: 'PATCH', body });
        toast.success('Brand updated.');
      }
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (b: Brand) => {
    const active = b.is_active !== false;
    const action = active ? 'deactivate' : 'activate';
    setBusy(true);
    try {
      await api(`/api/admin/catalog/brands/${b.id}/${action}/`, { method: 'POST' });
      toast.success(`Brand ${active ? 'deactivated' : 'activated'}.`);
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
          <h2 className="text-xl font-bold">Brands</h2>
          <p className="text-sm text-muted">Manage brands and brand SEO / AEO. Brands can be deactivated, never deleted.</p>
        </div>
        {canCreate && (
          <button type="button" onClick={startNew} className="btn-primary !px-4 !py-2.5 !text-sm">
            <PlusIcon className="h-4 w-4" aria-hidden="true" /> New brand
          </button>
        )}
      </div>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(searchInput.trim());
          setPage(1);
        }}
        className="flex max-w-md items-center gap-2 rounded-xl border border-line px-3 focus-within:border-ink">
        <SearchIcon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
        <input
          className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
          placeholder="Search brands…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
      </form>

      {editing !== null && (editing === 'new' ? canCreate : canUpdate) && (
        <form onSubmit={save} className="space-y-4 rounded-2xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold">{editing === 'new' ? 'Create brand' : `Edit ${editing.name}`}</h3>
            <button type="button" onClick={() => setEditing(null)} className="text-xs font-semibold underline">Cancel</button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="br-name">Name *</label>
              <input
                id="br-name"
                required
                className="input"
                value={form.name}
                onChange={(e) => {
                  const name = e.target.value;
                  setForm((f) => ({ ...f, name, slug: editing === 'new' && (!f.slug || f.slug === slugify(f.name)) ? slugify(name) : f.slug }));
                }}
              />
            </div>
            <div>
              <label className="label" htmlFor="br-slug">Slug</label>
              <input id="br-slug" className="input font-mono text-sm" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="br-web">Website URL</label>
              <input id="br-web" type="url" className="input" placeholder="https://..." value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="br-desc">Description</label>
              <textarea id="br-desc" className="input min-h-[80px]" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" className="h-4 w-4 accent-ink" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
              <span>Active (visible on storefront)</span>
            </label>
          </div>
          <p className="text-xs text-muted">Note: Upload or replace brand logos in Django Admin (/admin/).</p>
          <SeoAeoFields value={seo} onChange={setSeo} computedSeo={editing === 'new' ? null : editing.seo} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary !px-5 !py-2.5 !text-sm" disabled={busy}>{busy ? 'Saving…' : 'Save brand'}</button>
            <button type="button" className="btn-outline !px-5 !py-2.5 !text-sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : brands.length === 0 ? (
        <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">No brands found.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[660px] text-sm">
            <thead>
              <tr className="border-b border-ink text-left">
                <th className="px-4 py-3 font-semibold">Brand</th>
                <th className="px-4 py-3 font-semibold">Website</th>
                <th className="px-4 py-3 text-right font-semibold">Products</th>
                <th className="px-4 py-3 font-semibold">SEO</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {brands.map((b) => {
                const active = b.is_active !== false;
                return (
                  <tr key={b.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{b.name}</p>
                      <p className="font-mono text-xs text-muted">{b.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {b.website ? (
                        <a href={b.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">
                          Visit <ExternalLinkIcon className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">{b.product_count ?? 0}</td>
                    <td className="px-4 py-3 text-xs text-muted">{b.robots_index === false ? 'noindex' : b.meta_title ? 'Configured' : 'Default'}</td>
                    <td className="px-4 py-3"><StatusBadge status={active ? 'ACTIVE' : 'INACTIVE'} /></td>
                    <td className="px-4 py-3 text-right">
                      {canUpdate && (
                        <div className="inline-flex items-center gap-3">
                          <button type="button" onClick={() => startEdit(b)} className="text-xs font-semibold underline underline-offset-2">Edit</button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => toggleActive(b)}
                            className={`text-xs font-semibold underline underline-offset-2 ${active ? 'text-sale' : 'text-eco'}`}>
                            {active ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {!Array.isArray(data) && <Pager page={page} total={total} pageSize={PAGE_SIZE} onChange={setPage} />}
    </div>
  );
}
