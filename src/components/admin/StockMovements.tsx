import { api, asList } from '../../utils/api';
import { formatDate, humanize } from '../../utils/format';
import { useApi } from '../../hooks/useApi';
import { Spinner } from '../ui/Spinner';
import type { Paginated, StockMovement } from '../../types/api';

export function StockMovements({ productId }: { productId: number }) {
  const { data, loading, error } = useApi(
    () => api<Paginated<StockMovement> | StockMovement[]>('/api/admin/inventory/movements/', { query: { product: productId } }),
    [productId]
  );
  const rows = asList(data).slice(0, 8);

  return (
    <div className="border-t border-line pt-4">
      <h3 className="text-sm font-semibold">Recent movements</h3>
      {loading ? (
        <Spinner className="py-4" />
      ) : error ? (
        <p className="mt-2 text-xs text-muted">{error}</p>
      ) : rows.length === 0 ? (
        <p className="mt-2 text-xs text-muted">No stock movements recorded yet.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line text-xs">
          {rows.map((m) => (
            <li key={m.id} className="flex items-start justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="font-semibold">
                  {humanize(m.movement_type)}{' '}
                  <span className={`font-mono ${m.quantity >= 0 ? 'text-eco' : 'text-sale'}`}>
                    ({m.quantity >= 0 ? `+${m.quantity}` : m.quantity})
                  </span>
                </p>
                {m.variant_name && <p className="text-muted">Variant: {m.variant_name}</p>}
                {m.reason && <p className="break-words text-muted">{m.reason}</p>}
                <p className="text-muted">
                  {formatDate(m.created_at, true)}
                  {m.created_by_email ? ` · ${m.created_by_email}` : ''}
                </p>
              </div>
              <p className="shrink-0 whitespace-nowrap font-mono">
                {m.before_stock ?? '—'} → {m.after_stock ?? '—'}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
