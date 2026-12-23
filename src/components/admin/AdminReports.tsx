import { useEffect, useMemo, useState } from 'react';
import { DownloadIcon } from 'lucide-react';
import { toast } from 'sonner';
import { api, downloadReportCsv } from '../../utils/api';
import { errorMessage } from '../../utils/apiError';
import { formatLKR, humanize } from '../../utils/format';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../contexts/AuthContext';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import type { DashboardSummary, ReportPayload, ReportValue } from '../../types/api';

type ReportDef = {
  slug: string;
  label: string;
  endpoint: string;
  dateFilter: boolean;
  serverCsv: boolean;
};

const ALL_REPORTS: ReportDef[] = [
  { slug: 'inventory', label: 'Inventory / Stock', endpoint: '/api/admin/reports/inventory/', dateFilter: false, serverCsv: true },
  { slug: 'product-sales', label: 'Product Sales', endpoint: '/api/admin/reports/product-sales/', dateFilter: true, serverCsv: true },
  { slug: 'orders', label: 'Orders', endpoint: '/api/admin/reports/orders/', dateFilter: true, serverCsv: true },
  { slug: 'payments', label: 'Payments', endpoint: '/api/admin/reports/payments/', dateFilter: true, serverCsv: false },
  { slug: 'income', label: 'Income', endpoint: '/api/admin/reports/income/', dateFilter: true, serverCsv: false },
  { slug: 'customer-purchases', label: 'Customer Purchases', endpoint: '/api/admin/reports/customer-purchases/', dateFilter: true, serverCsv: false },
  { slug: 'discounts-promotions', label: 'Discounts & Promotions', endpoint: '/api/admin/reports/discounts-promotions/', dateFilter: true, serverCsv: false },
  { slug: 'cancellations-refunds', label: 'Cancellations & Refunds', endpoint: '/api/admin/reports/cancellations-refunds/', dateFilter: true, serverCsv: false }
];

const MONEY = /revenue|amount|total|volume|sales|spent|discount|income|fee|valuation|subtotal|value/i;
const COUNT_KEYS = /count|units|orders|times_used|sold/i;

function cell(key: string, value: ReportValue): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  const isNumeric = typeof value === 'number' || (typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value));
  if (isNumeric) {
    const n = Number(value);
    if (COUNT_KEYS.test(key) && !/revenue|amount|valuation|spent|income|subtotal/i.test(key)) {
      return n.toLocaleString();
    }
    return MONEY.test(key) ? `Rs. ${n.toLocaleString('en-LK', { maximumFractionDigits: 2 })}` : n.toLocaleString();
  }
  return String(value);
}

function downloadClientCsv(filename: string, tables: [string, Record<string, ReportValue>[]][], summary?: Record<string, ReportValue>) {
  const lines: string[] = [];
  const esc = (v: unknown) => {
    let s = String(v ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };

  if (summary && Object.keys(summary).length > 0) {
    lines.push('Metric,Value');
    Object.entries(summary).forEach(([k, v]) => lines.push(`${esc(humanize(k))},${esc(v)}`));
    lines.push('');
  }
  tables.forEach(([name, rows]) => {
    if (rows.length === 0) return;
    lines.push(esc(humanize(name)));
    const cols = Object.keys(rows[0]);
    lines.push(cols.map((c) => esc(humanize(c.replace(/__/g, ' ')))).join(','));
    rows.forEach((r) => lines.push(cols.map((c) => esc(r[c])).join(',')));
    lines.push('');
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 2000);
}

function BreakdownBars({ rows }: { rows: Record<string, ReportValue>[] }) {
  if (rows.length === 0) return null;
  const keys = Object.keys(rows[0]);
  const numericKey =
    keys.find((k) => /revenue|total_amount|total_spent|total_discount|units_sold|count|times_used/i.test(k)) ??
    keys.find((k) => typeof rows[0][k] === 'number');
  if (!numericKey) return null;

  const labelKey =
    keys.find((k) => /name|status|method|code|email|sku/i.test(k) && k !== numericKey) ??
    keys.find((k) => k !== numericKey);
  if (!labelKey) return null;

  const values = rows.map((r) => Math.max(0, Number(r[numericKey]) || 0));
  const maxVal = Math.max(...values, 0);
  if (maxVal <= 0) return null;

  return (
    <ul className="mt-3 space-y-2 rounded-2xl border border-line bg-surface/50 p-4">
      {rows.slice(0, 8).map((r, i) => {
        const val = Math.max(0, Number(r[numericKey]) || 0);
        const pct = Math.max(2, Math.round((val / maxVal) * 100));
        return (
          <li key={i} className="space-y-1 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="min-w-0 truncate font-medium">{String(r[labelKey] ?? '—')}</span>
              <span className="shrink-0 font-mono text-muted">{cell(numericKey, r[numericKey])}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white">
              <div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${pct}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function AdminReports() {
  const { can, canViewReport } = useAuth();
  const canFullReports = can('reports', 'view');

  const availableReports = useMemo(
    () => ALL_REPORTS.filter((r) => canViewReport(r.endpoint)),
    [canViewReport]
  );

  const today = new Date().toISOString().slice(0, 10);
  const monthStart = `${today.slice(0, 8)}01`;
  const [slug, setSlug] = useState<string>(() => availableReports[0]?.slug ?? 'inventory');
  const [range, setRange] = useState({ start_date: monthStart, end_date: today });

  useEffect(() => {
    if (availableReports.length > 0 && !availableReports.some((r) => r.slug === slug)) {
      setSlug(availableReports[0].slug);
    }
  }, [availableReports, slug]);

  const activeDef = availableReports.find((r) => r.slug === slug) ?? availableReports[0];

  const { data: dashSummary } = useApi(
    () => api<DashboardSummary>('/api/admin/reports/dashboard-summary/'),
    [],
    canFullReports
  );

  const { data, loading, error, reload } = useApi(
    () =>
      api<ReportPayload>(activeDef.endpoint, {
        query: activeDef.dateFilter ? range : undefined
      }),
    [activeDef?.endpoint, activeDef?.dateFilter, range.start_date, range.end_date],
    Boolean(activeDef)
  );

  if (availableReports.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-8 text-center">
        <p className="font-semibold">No report permissions assigned</p>
        <p className="mt-1 text-sm text-muted">Contact an administrator to grant Stock Reports or Full Reports access.</p>
      </div>
    );
  }

  const tables = data
    ? (Object.entries(data).filter(([, v]) => Array.isArray(v)) as [string, Record<string, ReportValue>[]][])
    : [];

  const exportCsv = async () => {
    try {
      if (activeDef.serverCsv) {
        await downloadReportCsv(activeDef.slug, activeDef.dateFilter ? range : undefined);
      } else {
        const name = activeDef.dateFilter
          ? `${activeDef.slug}_${range.start_date}_${range.end_date}.csv`
          : `${activeDef.slug}_report.csv`;
        downloadClientCsv(name, tables, data?.summary);
      }
      toast.success('CSV export started.');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold">Reports &amp; Analytics</h2>
        <p className="text-sm text-muted">
          {canFullReports
            ? 'Read-only analytics across inventory, sales, orders, payments, income, customers, promotions, and refunds.'
            : 'Read-only inventory and stock report access.'}
        </p>
      </div>

      {canFullReports && dashSummary && (
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Today revenue', value: formatLKR(dashSummary.today_revenue) },
            { label: 'Month-to-date', value: formatLKR(dashSummary.month_to_date_revenue) },
            { label: 'Active orders', value: String(dashSummary.active_orders_count) },
            { label: 'Pending bank slips', value: String(dashSummary.pending_bank_verifications_count) },
            { label: 'Low stock alerts', value: String(dashSummary.low_stock_alerts_count) }
          ].map((k) => (
            <div key={k.label} className="rounded-2xl border border-line bg-surface/50 p-4">
              <dt className="text-xs text-muted">{k.label}</dt>
              <dd className="mt-1 break-words font-display text-lg font-bold">{k.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-auto">
          <label htmlFor="rp-type" className="label">Report</label>
          <select id="rp-type" className="input" value={activeDef.slug} onChange={(e) => setSlug(e.target.value)}>
            {availableReports.map((r) => (
              <option key={r.slug} value={r.slug}>{r.label}</option>
            ))}
          </select>
        </div>
        {activeDef.dateFilter && (
          <>
            <div className="w-full sm:w-auto">
              <label htmlFor="rp-from" className="label">From</label>
              <input id="rp-from" type="date" className="input" value={range.start_date} max={range.end_date} onChange={(e) => setRange((r) => ({ ...r, start_date: e.target.value }))} />
            </div>
            <div className="w-full sm:w-auto">
              <label htmlFor="rp-to" className="label">To</label>
              <input id="rp-to" type="date" className="input" value={range.end_date} min={range.start_date} onChange={(e) => setRange((r) => ({ ...r, end_date: e.target.value }))} />
            </div>
          </>
        )}
        <button type="button" onClick={exportCsv} className="btn-outline w-full sm:w-auto" disabled={!data}>
          <DownloadIcon className="h-4 w-4" aria-hidden="true" /> Export CSV
        </button>
      </div>

      <div>
        {loading ? (
          <Spinner label="Generating report…" />
        ) : error || !data ? (
          <ErrorState message={error ?? 'No data.'} onRetry={reload} />
        ) : (
          <div className="space-y-8">
            <h3 className="headline text-2xl sm:text-3xl">{data.report ?? humanize(activeDef.slug)}</h3>
            {data.summary && (
              <dl className="grid grid-cols-1 gap-x-10 gap-y-6 border-y border-line py-6 sm:grid-cols-2 lg:grid-cols-4">
                {Object.entries(data.summary).map(([k, v], i) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-xs text-muted">{humanize(k)}</dt>
                    <dd className={`mt-1 break-words font-display font-bold ${i === 0 ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}`}>
                      {cell(k, v)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {tables.map(([name, rows]) => (
              <section key={name} className="min-w-0">
                <h4 className="font-semibold">{humanize(name)}</h4>
                {rows.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">No records in this period.</p>
                ) : (
                  <>
                    <BreakdownBars rows={rows} />
                    <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-white">
                      <table className="w-full min-w-[520px] text-sm">
                        <thead>
                          <tr className="border-b border-ink text-left">
                            {Object.keys(rows[0]).map((k) => (
                              <th key={k} scope="col" className="px-4 py-2.5 font-semibold">
                                {humanize(k.replace(/__/g, ' '))}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {rows.map((r, i) => (
                            <tr key={i}>
                              {Object.entries(r).map(([k, v]) => (
                                <td key={k} className="px-4 py-2.5">{cell(k, v)}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
