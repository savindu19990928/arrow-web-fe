import React, { useState } from 'react';
import { AlertTriangleIcon, SearchIcon } from 'lucide-react';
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
import { VariantColorInfo } from '../product/VariantColorInfo';
import type { AdminOrderDetail, OrderStatus, OrderSummary, Paginated } from '../../types/api';

const allStatuses: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'HANDED_OVER', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED', 'RETURNED'];
const deliveryStatuses: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'HANDED_OVER', 'IN_TRANSIT', 'DELIVERED'];
const PAGE_SIZE = 20;

export function AdminOrders() {
  const { isAdmin, can } = useAuth();
  const canUpdate = can('orders', 'update');
  const editableStatuses = isAdmin ? allStatuses : deliveryStatuses;

  const [filters, setFilters] = useState({ status: '', payment_status: '', payment_method: '', search: '' });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useApi(
    () => api<Paginated<OrderSummary>>('/api/admin/orders/', { query: { ...filters, ordering: '-placed_at', page, page_size: PAGE_SIZE } }),
    [filters.status, filters.payment_status, filters.payment_method, filters.search, page]
  );

  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AdminOrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [form, setForm] = useState({
    status: 'PROCESSING' as OrderStatus,
    courier_name: '',
    tracking_number: '',
    estimated_arrival_date: '',
    delivery_notes: '',
    shipping_recipient_name: '',
    shipping_phone: '',
    shipping_address_line1: '',
    shipping_address_line2: '',
    shipping_city: '',
    shipping_state: '',
    shipping_postal_code: '',
    shipping_country: 'Sri Lanka',
    note: ''
  });
  const [cancelReason, setCancelReason] = useState('');
  const [busy, setBusy] = useState(false);
  const orders = asList(data);

  const setFilter = (k: keyof typeof filters, v: string) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };

  const openOrder = async (o: OrderSummary) => {
    if (expandedId === o.id) {
      setExpandedId(null);
      setDetail(null);
      return;
    }
    setExpandedId(o.id);
    setCancelReason('');
    setDetailLoading(true);
    try {
      const full = await api<AdminOrderDetail>(`/api/admin/orders/${o.id}/`);
      setDetail(full);
      setForm({
        status: full.status,
        courier_name: full.courier_name ?? '',
        tracking_number: full.tracking_number ?? '',
        estimated_arrival_date: full.estimated_arrival_date ? full.estimated_arrival_date.slice(0, 10) : '',
        delivery_notes: full.delivery_notes ?? '',
        shipping_recipient_name: full.shipping_recipient_name ?? '',
        shipping_phone: full.shipping_phone ?? '',
        shipping_address_line1: full.shipping_address_line1 ?? '',
        shipping_address_line2: full.shipping_address_line2 ?? '',
        shipping_city: full.shipping_city ?? '',
        shipping_state: full.shipping_state ?? '',
        shipping_postal_code: full.shipping_postal_code ?? '',
        shipping_country: full.shipping_country ?? 'Sri Lanka',
        note: ''
      });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDetailLoading(false);
    }
  };

  // Send strictly allowed delivery/status fields only (never immutable financial/item fields).
  const saveDelivery = async (e: React.FormEvent, id: number) => {
    e.preventDefault();
    setBusy(true);
    try {
      const payload: Record<string, string | null> = {
        status: form.status,
        courier_name: form.courier_name.trim(),
        tracking_number: form.tracking_number.trim(),
        estimated_arrival_date: form.estimated_arrival_date || null,
        delivery_notes: form.delivery_notes.trim(),
        shipping_recipient_name: form.shipping_recipient_name.trim(),
        shipping_phone: form.shipping_phone.trim(),
        shipping_address_line1: form.shipping_address_line1.trim(),
        shipping_address_line2: form.shipping_address_line2.trim(),
        shipping_city: form.shipping_city.trim(),
        shipping_state: form.shipping_state.trim(),
        shipping_postal_code: form.shipping_postal_code.trim(),
        shipping_country: form.shipping_country.trim()
      };
      if (form.note.trim()) payload.note = form.note.trim();

      await api(`/api/admin/orders/${id}/`, { method: 'PATCH', body: payload });
      toast.success('Order delivery details updated.');
      setForm((f) => ({ ...f, note: '' }));
      const refreshed = await api<AdminOrderDetail>(`/api/admin/orders/${id}/`);
      setDetail(refreshed);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const cancelOrder = async (id: number) => {
    if (!isAdmin) return;
    if (!cancelReason.trim()) {
      toast.error('Please enter a cancellation reason.');
      return;
    }
    if (!window.confirm('Cancel this order and restore reserved stock?')) return;
    setBusy(true);
    try {
      await api(`/api/admin/orders/${id}/cancel/`, {
        method: 'POST',
        body: { reason: cancelReason.trim() }
      });
      toast.success('Order cancelled and stock restored.');
      setCancelReason('');
      const refreshed = await api<AdminOrderDetail>(`/api/admin/orders/${id}/`);
      setDetail(refreshed);
      reload();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h2 className="text-xl font-bold">Orders &amp; Deliveries</h2>
        <p className="text-sm text-muted">
          Order prices and items are immutably snapshotted at checkout. Only status and delivery fields can be updated. Orders can never be deleted{isAdmin ? '; only Admins can cancel.' : '.'}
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
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order number, name, email…" className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none" aria-label="Search orders" />
        </form>
        <select className="input" value={filters.status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Order status">
          <option value="">All statuses</option>
          {allStatuses.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
        </select>
        <select className="input" value={filters.payment_status} onChange={(e) => setFilter('payment_status', e.target.value)} aria-label="Payment status">
          <option value="">All payments</option>
          {['PENDING', 'SUCCESSFUL', 'FAILED', 'REFUNDED'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
        </select>
        <select className="input" value={filters.payment_method} onChange={(e) => setFilter('payment_method', e.target.value)} aria-label="Payment method">
          <option value="">All methods</option>
          {['PAYHERE', 'BANK_TRANSFER', 'CARD_ONLINE'].map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
        </select>
      </div>

      <div className="mt-6">
        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : orders.length === 0 ? (
          <p className="rounded-2xl bg-surface p-8 text-center text-sm text-muted">No orders match these filters.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[780px] text-sm">
              <thead>
                <tr className="border-b border-ink text-left">
                  <th scope="col" className="px-4 py-3 font-semibold">Order</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Customer</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Payment</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">Total</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((o) => {
                  const isOpen = expandedId === o.id;
                  const paymentGated =
                    detail &&
                    detail.id === o.id &&
                    (detail.payment_method === 'BANK_TRANSFER' || detail.payment_method === 'PAYHERE') &&
                    detail.payment_status !== 'SUCCESSFUL';
                  return (
                    <React.Fragment key={o.id}>
                      <tr>
                        <td className="px-4 py-3">
                          <p className="font-mono font-semibold">{o.order_number}</p>
                          <p className="text-xs text-muted">{formatDate(o.placed_at, true)}</p>
                        </td>
                        <td className="px-4 py-3">{o.customer_name}</td>
                        <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                        <td className="px-4 py-3">
                          <span className="mr-2 text-xs text-muted">{humanize(o.payment_method)}</span>
                          <StatusBadge status={o.payment_status} />
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">{formatLKR(o.total_amount)}</td>
                        <td className="px-4 py-3 text-right">
                          <button type="button" className="text-xs font-semibold underline underline-offset-2" onClick={() => openOrder(o)}>
                            {isOpen ? 'Close' : canUpdate ? 'Manage' : 'View'}
                          </button>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr>
                          <td colSpan={6} className="bg-surface/70 p-4 sm:p-6">
                            {detailLoading || !detail || detail.id !== o.id ? (
                              <Spinner className="py-6" />
                            ) : (
                              <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                                {/* Immutable snapshot side */}
                                <div className="min-w-0 space-y-4">
                                  <div className="rounded-xl border border-line bg-white p-4">
                                    <h3 className="text-sm font-bold">Snapshotted order items (read-only)</h3>
                                    <ul className="mt-3 divide-y divide-line text-xs">
                                      {detail.items.map((item) => (
                                        <li key={item.id} className="flex justify-between gap-3 py-2">
                                          <div className="min-w-0">
                                            <p className="font-semibold">{item.product_name} × {item.quantity}</p>
                                            <VariantColorInfo variantName={item.variant_name} color={item.variant_color} colorHex={item.variant_color_hex} />
                                            <p className="text-muted">Unit: {formatLKR(item.unit_price)}{item.sku ? ` · ${item.sku}` : ''}</p>
                                            {item.warranty_snapshot && <p className="text-muted">Warranty: {item.warranty_snapshot}</p>}
                                          </div>
                                          <p className="shrink-0 font-semibold">{formatLKR(item.total_price)}</p>
                                        </li>
                                      ))}
                                    </ul>
                                    <dl className="mt-3 space-y-1 border-t border-line pt-3 text-xs">
                                      <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatLKR(detail.subtotal)}</dd></div>
                                      {parseFloat(detail.discount_amount) > 0 && (
                                        <div className="flex justify-between"><dt className="text-muted">Discount {detail.coupon_code ? `(${detail.coupon_code})` : ''}</dt><dd>− {formatLKR(detail.discount_amount)}</dd></div>
                                      )}
                                      <div className="flex justify-between"><dt className="text-muted">Delivery</dt><dd>{formatLKR(detail.delivery_charge)}</dd></div>
                                      <div className="flex justify-between border-t border-line pt-1.5 text-sm font-bold"><dt>Total</dt><dd>{formatLKR(detail.total_amount)}</dd></div>
                                    </dl>
                                  </div>

                                  {detail.status_history && detail.status_history.length > 0 && (
                                    <div className="rounded-xl border border-line bg-white p-4">
                                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted">Status history</h4>
                                      <ol className="mt-2 space-y-2 text-xs">
                                        {[...detail.status_history].reverse().map((h) => (
                                          <li key={`${h.id}-${h.created_at}`} className="border-l-2 border-line pl-3">
                                            <p className="font-semibold">{humanize(h.status)} · <span className="font-normal text-muted">{formatDate(h.created_at, true)}</span></p>
                                            {h.note && <p className="text-ink-700">{h.note}</p>}
                                          </li>
                                        ))}
                                      </ol>
                                    </div>
                                  )}
                                </div>

                                {/* Delivery & status update side */}
                                <div className="min-w-0 space-y-4">
                                  {paymentGated && (
                                    <p className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                                      <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                                      <span>Payment is {humanize(detail.payment_status)}. Fulfillment transitions are blocked until payment succeeds.</span>
                                    </p>
                                  )}

                                  <form onSubmit={(e) => saveDelivery(e, o.id)} className="space-y-3 rounded-xl border border-line bg-white p-4">
                                    <h3 className="text-sm font-bold">Status &amp; delivery details</h3>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                      <div>
                                        <label className="label">Order status</label>
                                        <select className="input" disabled={!canUpdate} value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as OrderStatus }))}>
                                          {editableStatuses.map((s) => <option key={s} value={s}>{humanize(s)}</option>)}
                                        </select>
                                      </div>
                                      <div>
                                        <label className="label">Estimated arrival</label>
                                        <input type="date" className="input" disabled={!canUpdate} value={form.estimated_arrival_date} onChange={(e) => setForm((f) => ({ ...f, estimated_arrival_date: e.target.value }))} />
                                      </div>
                                      <div>
                                        <label className="label">Courier name</label>
                                        <input className="input" disabled={!canUpdate} value={form.courier_name} onChange={(e) => setForm((f) => ({ ...f, courier_name: e.target.value }))} placeholder="Domex Express" />
                                      </div>
                                      <div>
                                        <label className="label">Tracking number</label>
                                        <input className="input font-mono text-xs" disabled={!canUpdate} value={form.tracking_number} onChange={(e) => setForm((f) => ({ ...f, tracking_number: e.target.value }))} />
                                      </div>
                                      <div>
                                        <label className="label">Recipient name</label>
                                        <input className="input" disabled={!canUpdate} value={form.shipping_recipient_name} onChange={(e) => setForm((f) => ({ ...f, shipping_recipient_name: e.target.value }))} />
                                      </div>
                                      <div>
                                        <label className="label">Recipient phone</label>
                                        <input className="input" disabled={!canUpdate} value={form.shipping_phone} onChange={(e) => setForm((f) => ({ ...f, shipping_phone: e.target.value }))} />
                                      </div>
                                      <div className="sm:col-span-2">
                                        <label className="label">Address line 1</label>
                                        <input className="input" disabled={!canUpdate} value={form.shipping_address_line1} onChange={(e) => setForm((f) => ({ ...f, shipping_address_line1: e.target.value }))} />
                                      </div>
                                      <div className="sm:col-span-2">
                                        <label className="label">Address line 2</label>
                                        <input className="input" disabled={!canUpdate} value={form.shipping_address_line2} onChange={(e) => setForm((f) => ({ ...f, shipping_address_line2: e.target.value }))} />
                                      </div>
                                      <div>
                                        <label className="label">City</label>
                                        <input className="input" disabled={!canUpdate} value={form.shipping_city} onChange={(e) => setForm((f) => ({ ...f, shipping_city: e.target.value }))} />
                                      </div>
                                      <div>
                                        <label className="label">Province / State</label>
                                        <input className="input" disabled={!canUpdate} value={form.shipping_state} onChange={(e) => setForm((f) => ({ ...f, shipping_state: e.target.value }))} />
                                      </div>
                                      <div>
                                        <label className="label">Postal code</label>
                                        <input className="input" disabled={!canUpdate} value={form.shipping_postal_code} onChange={(e) => setForm((f) => ({ ...f, shipping_postal_code: e.target.value }))} />
                                      </div>
                                      <div>
                                        <label className="label">Country</label>
                                        <input className="input" disabled={!canUpdate} value={form.shipping_country} onChange={(e) => setForm((f) => ({ ...f, shipping_country: e.target.value }))} />
                                      </div>
                                      <div className="sm:col-span-2">
                                        <label className="label">Delivery notes</label>
                                        <input className="input" disabled={!canUpdate} value={form.delivery_notes} onChange={(e) => setForm((f) => ({ ...f, delivery_notes: e.target.value }))} />
                                      </div>
                                      <div className="sm:col-span-2">
                                        <label className="label">Status history note (optional)</label>
                                        <input className="input" disabled={!canUpdate} value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} placeholder="Dispatched from Colombo warehouse" />
                                      </div>
                                    </div>
                                    {canUpdate && (
                                      <button type="submit" className="btn-primary !px-5 !py-2 !text-sm" disabled={busy}>
                                        {busy ? 'Saving…' : 'Save delivery update'}
                                      </button>
                                    )}
                                  </form>

                                  {isAdmin && detail.status !== 'CANCELLED' && detail.status !== 'DELIVERED' && (
                                    <div className="space-y-2 rounded-xl border border-sale/30 bg-white p-4">
                                      <h4 className="text-sm font-bold text-sale">Admin-only: Cancel order</h4>
                                      <p className="text-xs text-muted">Atomically cancels the order, restores reserved stock, and notifies the customer.</p>
                                      <div className="flex flex-col gap-2 sm:flex-row">
                                        <input
                                          className="input min-w-0 flex-1"
                                          placeholder="Cancellation reason"
                                          value={cancelReason}
                                          onChange={(e) => setCancelReason(e.target.value)}
                                        />
                                        <button type="button" disabled={busy} onClick={() => cancelOrder(o.id)} className="btn-outline shrink-0 !border-sale !px-4 !py-2 !text-xs !text-sale hover:!bg-sale hover:!text-white">
                                          Cancel order
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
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
