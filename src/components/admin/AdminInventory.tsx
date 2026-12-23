import { useState } from 'react';
import { SearchIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api, asList } from '../../utils/api';
import { errorMessage } from '../../utils/apiError';
import { formatDate, humanize } from '../../utils/format';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../contexts/AuthContext';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import { Pager } from '../ui/Pager';
import { StockMovements } from './StockMovements';
import type { Paginated, StockLevel, StockMovement } from '../../types/api';

const PAGE_SIZE = 20;
const movementTypes = ['RESTOCK', 'SALE', 'RETURN', 'ADJUSTMENT', 'DAMAGE', 'CANCELLATION'];

export function AdminInventory() {
  const { can } = useAuth();
  const canUpdate = can('stock', 'update');

  const [tab, setTab] = useState<'levels' | 'ledger'>('levels');
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [levelSearchInput, setLevelSearchInput] = useState('');
  const [levelSearch, setLevelSearch] = useState('');
  const [levelPage, setLevelPage] = useState(1);

  const [ledgerFilter, setLedgerFilter] = useState('');
  const [ledgerSearchInput, setLedgerSearchInput] = useState('');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerPage, setLedgerPage] = useState(1);

  const { data, loading, error, reload } = useApi(
    () =>
      api<Paginated<StockLevel>>('/api/admin/inventory/stock-levels/', {
        query: {
          low_stock: filter === 'low' ? true : undefined,
          out_of_stock: filter === 'out' ? true : undefined,
          search: levelSearch || undefined,
          page: levelPage,
          page_size: PAGE_SIZE
        }
      }),
    [filter, levelSearch, levelPage]
  );

  const { data: ledgerData, loading: ledgerLoading, error: ledgerError, reload: reloadLedger } = useApi(
    () =>
      api<Paginated<StockMovement>>('/api/admin/inventory/movements/', {
        query: {
          movement_type: ledgerFilter || undefined,
          search: ledgerSearch || undefined,
          page: ledgerPage,
          page_size: PAGE_SIZE
        }
      }),
    [ledgerFilter, ledgerSearch, ledgerPage],
    tab === 'ledger'
  );

  const [adjusting, setAdjusting] = useState<StockLevel | null>(null);
  const [form, setForm] = useState({ variant_id: '', quantity: '', movement_type: 'RESTOCK', reason: '' });
  const [busy, setBusy] = useState(false);

  const levels = asList(data);
  const movements = asList(ledgerData);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjusting || !canUpdate) return;
    const qty = Number(form.quantity);
    if (!Number.isInteger(qty) || qty === 0) {
      toast.error('Enter a non-zero whole number (positive to add, negative to deduct).');
      return;
    }
    setBusy(true);
    try {
      await api('/api/admin/inventory/adjust/', {
        method: 'POST',
        body: {
          product_id: adjusting.id,
          ...(form.variant_id.trim() ? { variant_id: Number(form.variant_id) } : {}),
          quantity: qty,
          movement_type: form.movement_type,
          reason: form.reason.trim()
        }
      });
      toast.success(`Stock updated for ${adjusting.name}`);
      setAdjusting(null);
      setForm({ variant_id: '', quantity: '', movement_type: 'RESTOCK', reason: '' });
      reload();
      if (tab === 'ledger') reloadLedger();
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
          <h2 className="text-xl font-bold">Inventory &amp; Stock Movements</h2>
          <p className="text-sm text-muted">Monitor stock levels, apply signed atomic adjustments, and inspect the immutable stock ledger.</p>
        </div>
        <div className="flex flex-wrap gap-1 rounded-2xl bg-surface p-1 text-xs font-semibold sm:rounded-full" role="tablist" aria-label="Inventory views">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'levels'}
            onClick={() => setTab('levels')}
            className={`rounded-full px-3.5 py-2 ${tab === 'levels' ? 'bg-ink text-white' : 'hover:bg-white'}`}>
            Stock levels
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'ledger'}
            onClick={() => setTab('ledger')}
            className={`rounded-full px-3.5 py-2 ${tab === 'ledger' ? 'bg-ink text-white' : 'hover:bg-white'}`}>
            Movements ledger
          </button>
        </div>
      </div>

      {tab === 'levels' ? (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <section className="min-w-0 space-y-4" aria-labelledby="inv-h">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <form
                role="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  setLevelSearch(levelSearchInput.trim());
                  setLevelPage(1);
                }}
                className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-line px-3 focus-within:border-ink sm:max-w-xs">
                <SearchIcon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <input
                  className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none"
                  placeholder="Name, SKU, category…"
                  value={levelSearchInput}
                  onChange={(e) => setLevelSearchInput(e.target.value)}
                />
              </form>
              <div className="flex flex-wrap gap-1 rounded-2xl bg-surface p-1 text-xs font-semibold sm:rounded-full" role="group" aria-label="Filter stock">
                {(['all', 'low', 'out'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => {
                      setFilter(f);
                      setLevelPage(1);
                    }}
                    aria-pressed={filter === f}
                    className={`rounded-full px-3 py-1.5 ${filter === f ? 'bg-ink text-white' : ''}`}>
                    {f === 'all' ? 'All' : f === 'low' ? 'Low stock' : 'Out of stock'}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <Spinner />
            ) : error ? (
              <ErrorState message={error} onRetry={reload} />
            ) : levels.length === 0 ? (
              <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">No products match this filter.</p>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-line bg-white">
                <table className="w-full min-w-[460px] text-sm">
                  <thead>
                    <tr className="border-b border-ink text-left">
                      <th scope="col" className="px-4 py-3 font-semibold">Product</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold">Stock</th>
                      <th scope="col" className="px-4 py-3 text-right font-semibold"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {levels.map((l) => (
                      <tr key={l.id} className={adjusting?.id === l.id ? 'bg-surface' : ''}>
                        <td className="px-4 py-3">
                          <p className="font-medium">{l.name}</p>
                          <p className="text-xs text-muted">{l.sku} · {l.category_name}</p>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={`font-display text-lg font-bold ${l.is_out_of_stock ? 'text-sale' : l.is_low_stock ? 'text-amber-700' : ''}`}>
                            {l.stock_quantity}
                          </span>
                          <p className="text-[11px] text-muted">min {l.low_stock_threshold}</p>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button type="button" className="text-xs font-semibold underline underline-offset-2" onClick={() => setAdjusting(l)}>
                            {canUpdate ? 'Adjust' : 'History'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pager page={levelPage} total={data?.count ?? 0} pageSize={PAGE_SIZE} onChange={setLevelPage} />
          </section>

          <form onSubmit={submit} className="h-fit min-w-0 space-y-4 rounded-2xl bg-surface p-6 lg:sticky lg:top-24">
            <h3 id="inv-h" className="font-display text-xl font-semibold">{canUpdate ? 'Adjust stock' : 'Product stock history'}</h3>
            {adjusting ? (
              <>
                <p className="text-sm">
                  <strong>{adjusting.name}</strong> <span className="text-muted">· currently {adjusting.stock_quantity}</span>
                </p>
                {canUpdate && (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="adj-type" className="label">Movement</label>
                        <select id="adj-type" className="input" value={form.movement_type} onChange={(e) => setForm((f) => ({ ...f, movement_type: e.target.value }))}>
                          {movementTypes.map((m) => (
                            <option key={m} value={m}>{humanize(m)}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="adj-qty" className="label">Quantity (+ / −)</label>
                        <input
                          id="adj-qty"
                          type="number"
                          step="1"
                          className="input"
                          required
                          placeholder="e.g. 10 or -2"
                          value={form.quantity}
                          onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="adj-var" className="label">Variant ID (optional)</label>
                        <input
                          id="adj-var"
                          className="input"
                          inputMode="numeric"
                          placeholder="Leave blank for base product stock"
                          value={form.variant_id}
                          onChange={(e) => setForm((f) => ({ ...f, variant_id: e.target.value.replace(/\D/g, '') }))}
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="adj-reason" className="label">Reason *</label>
                      <input id="adj-reason" className="input" required placeholder="Container shipment batch #…" value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="submit" className="btn-primary !px-5 !py-2 !text-sm" disabled={busy}>
                        {busy ? 'Saving…' : 'Save adjustment'}
                      </button>
                      <button type="button" className="btn-outline !px-5 !py-2 !text-sm" onClick={() => setAdjusting(null)}>Cancel</button>
                    </div>
                  </>
                )}
                <StockMovements productId={adjusting.id} />
              </>
            ) : (
              <p className="text-sm text-muted">
                Choose “{canUpdate ? 'Adjust' : 'History'}” on a product to inspect its ledger{canUpdate ? ' or restock/deduct quantities' : ''}. Every change is recorded immutably.
              </p>
            )}
          </form>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                setLedgerSearch(ledgerSearchInput.trim());
                setLedgerPage(1);
              }}
              className="flex items-center gap-2 rounded-xl border border-line px-3 focus-within:border-ink">
              <SearchIcon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <input
                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
                placeholder="Search product, SKU, reason, ref…"
                value={ledgerSearchInput}
                onChange={(e) => setLedgerSearchInput(e.target.value)}
              />
            </form>
            <select
              className="input"
              value={ledgerFilter}
              onChange={(e) => {
                setLedgerFilter(e.target.value);
                setLedgerPage(1);
              }}
              aria-label="Movement type filter">
              <option value="">All movements</option>
              {movementTypes.map((m) => (
                <option key={m} value={m}>{humanize(m)}</option>
              ))}
            </select>
          </div>

          {ledgerLoading ? (
            <Spinner />
          ) : ledgerError ? (
            <ErrorState message={ledgerError} onRetry={reloadLedger} />
          ) : movements.length === 0 ? (
            <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">No stock movements found.</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-line bg-white">
              <table className="w-full min-w-[780px] text-sm">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Product</th>
                    <th className="px-4 py-3 font-semibold">Type</th>
                    <th className="px-4 py-3 text-right font-semibold">Qty</th>
                    <th className="px-4 py-3 text-right font-semibold">Before → After</th>
                    <th className="px-4 py-3 font-semibold">Reason &amp; Actor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {movements.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">{formatDate(m.created_at, true)}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{m.product_name ?? `Product #${m.product}`}</p>
                        <p className="text-xs text-muted">{m.product_sku}{m.variant_name ? ` · ${m.variant_name}` : ''}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">{humanize(m.movement_type)}</td>
                      <td className={`px-4 py-3 text-right font-mono font-semibold ${m.quantity >= 0 ? 'text-eco' : 'text-sale'}`}>
                        {m.quantity >= 0 ? `+${m.quantity}` : m.quantity}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs whitespace-nowrap">
                        {m.before_stock ?? '—'} → {m.after_stock ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="break-words">{m.reason || '—'}</p>
                        <p className="text-muted">{m.created_by_email ?? 'System'}{m.reference_id ? ` · ${m.reference_id}` : ''}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pager page={ledgerPage} total={ledgerData?.count ?? 0} pageSize={PAGE_SIZE} onChange={setLedgerPage} />
        </div>
      )}
    </div>
  );
}
