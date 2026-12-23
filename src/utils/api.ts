import { ApiError } from './apiError';
import type { Paginated } from '../types/api';

/** Live Arrow Ventures backend (see FRONTEND_DEVELOPER_PROMPT §6). */
const DEFAULT_API_BASE_URL = 'https://arrowapi-813344430767.asia-southeast1.run.app';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

const KEYS = {
  access: 'av_access',
  refresh: 'av_refresh',
  guest: 'arrow_guest_token',
  guestOrderTokens: 'av_guest_order_tokens'
};

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  form?: FormData;
  query?: Record<string, QueryValue>;
  headers?: Record<string, string>;
}

export const tokens = {
  get access(): string | null {
    return localStorage.getItem(KEYS.access);
  },
  get refresh(): string | null {
    return localStorage.getItem(KEYS.refresh);
  },
  set(access: string, refresh?: string) {
    localStorage.setItem(KEYS.access, access);
    if (refresh) localStorage.setItem(KEYS.refresh, refresh);
  },
  clear() {
    localStorage.removeItem(KEYS.access);
    localStorage.removeItem(KEYS.refresh);
  }
};

export function getGuestToken(): string {
  let token = localStorage.getItem(KEYS.guest);
  if (!token) {
    token =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Math.random().toString(16).slice(2)}${Date.now().toString(16)}`;
    localStorage.setItem(KEYS.guest, token);
  }
  return token;
}

export function syncGuestToken(serverToken?: string | null) {
  if (!serverToken || tokens.access) return;
  if (localStorage.getItem(KEYS.guest) !== serverToken) {
    localStorage.setItem(KEYS.guest, serverToken);
  }
}

export function resetGuestToken() {
  localStorage.removeItem(KEYS.guest);
}

function readGuestOrderTokenMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(KEYS.guestOrderTokens);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveGuestOrderToken(orderNumber: string, token?: string | null) {
  if (!orderNumber || !token) return;
  const key = orderNumber.trim().toUpperCase();
  const map = readGuestOrderTokenMap();
  map[key] = token;
  try {
    localStorage.setItem(KEYS.guestOrderTokens, JSON.stringify(map));
  } catch {
    /* ignore quota errors */
  }
}

export function getGuestOrderToken(orderNumber?: string | null): string | null {
  if (!orderNumber) return null;
  const key = orderNumber.trim().toUpperCase();
  return readGuestOrderTokenMap()[key] ?? null;
}

function buildQuery(query?: Record<string, QueryValue>): URLSearchParams {
  const params = new URLSearchParams();
  if (!query) return params;
  Object.entries(query).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  });
  return params;
}

function headers(isForm: boolean, extra?: Record<string, string>): HeadersInit {
  const h: Record<string, string> = { Accept: 'application/json' };
  if (!isForm) h['Content-Type'] = 'application/json';
  const access = tokens.access;
  if (access) h.Authorization = `Bearer ${access}`;
  h['X-Guest-Token'] = getGuestToken();
  if (extra) {
    Object.entries(extra).forEach(([k, v]) => {
      if (v) h[k] = v;
    });
  }
  return h;
}

async function send(path: string, opts: RequestOptions, params: URLSearchParams): Promise<Response> {
  const qs = params.toString();
  try {
    return await fetch(`${API_BASE_URL}${path}${qs ? `?${qs}` : ''}`, {
      method: opts.method ?? 'GET',
      headers: headers(Boolean(opts.form), opts.headers),
      body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined)
    });
  } catch {
    throw new ApiError(0, "We couldn't reach the Arrow Ventures store. Check your connection and try again.");
  }
}

let refreshing: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  const refresh = tokens.refresh;
  if (!refresh) return false;
  if (!refreshing) {
    refreshing = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/refresh/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ refresh })
        });
        if (!res.ok) return false;
        const data = (await res.json()) as {
          access?: string;
          refresh?: string;
          data?: { access?: string; refresh?: string };
        };
        const access = data.access ?? data.data?.access;
        const rotatedRefresh = data.refresh ?? data.data?.refresh;
        if (!access) return false;
        tokens.set(access, rotatedRefresh);
        return true;
      } catch {
        return false;
      } finally {
        setTimeout(() => {
          refreshing = null;
        }, 0);
      }
    })();
  }
  return refreshing;
}

function handleRevokedAuth() {
  tokens.clear();
  window.dispatchEvent(new Event('av:auth-expired'));
}

function rateLimitMessage(res: Response): string {
  const retryAfter = res.headers.get('Retry-After');
  if (retryAfter && /^\d+$/.test(retryAfter.trim())) {
    return `Too many requests. Please wait ${retryAfter.trim()} seconds and try again.`;
  }
  return 'Too many requests. Please wait a moment and try again.';
}

function firstFieldError(errors: unknown): string | undefined {
  if (!errors || typeof errors !== 'object') return undefined;
  for (const value of Object.values(errors as Record<string, unknown>)) {
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
    if (typeof value === 'string') return value;
  }
  return undefined;
}

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 204) return {} as T;
  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      if (!res.ok) {
        const msg = res.status === 429 ? rateLimitMessage(res) : `The server returned an unexpected response (${res.status}).`;
        throw new ApiError(res.status, msg);
      }
      return text as unknown as T;
    }
  }
  if (!res.ok) {
    const errors = (data.errors as Record<string, string[]> | undefined) ?? undefined;
    const detail =
      (typeof data.detail === 'string' && data.detail) ||
      (typeof data.message === 'string' && data.message) ||
      firstFieldError(errors) ||
      firstFieldError(data) ||
      (res.status === 429 ? rateLimitMessage(res) : `Request failed (${res.status})`);
    throw new ApiError(res.status, detail, errors);
  }
  return data as T;
}

export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const params = buildQuery(opts.query);
  const hadAccess = Boolean(tokens.access);
  let res = await send(path, opts, params);
  const isAuthEndpoint =
    path === '/api/auth/refresh/' || path === '/api/auth/login/' || path === '/api/auth/register/';
  if (res.status === 401 && !isAuthEndpoint && (hadAccess || Boolean(tokens.refresh))) {
    if (await tryRefresh()) {
      res = await send(path, opts, params);
    } else if (hadAccess) {
      handleRevokedAuth();
    }
  }
  const issuedGuest = res.headers.get('X-Guest-Token');
  if (issuedGuest) syncGuestToken(issuedGuest);
  return parse<T>(res);
}

export function asList<T>(data: T[] | Paginated<T> | null | undefined): T[] {
  if (!data) return [];
  return Array.isArray(data) ? data : data.results ?? [];
}

async function fetchAuthorizedBlob(
  path: string,
  query: Record<string, QueryValue>,
  accept: string,
  extraHeaders?: Record<string, string>
): Promise<{ blob: Blob; contentType: string; filename?: string }> {
  const qs = buildQuery(query).toString();
  const url = `${API_BASE_URL}${path}${qs ? `?${qs}` : ''}`;
  const doFetch = () => {
    const h: Record<string, string> = {
      Accept: accept,
      'X-Guest-Token': getGuestToken(),
      ...(tokens.access ? { Authorization: `Bearer ${tokens.access}` } : {})
    };
    if (extraHeaders) {
      Object.entries(extraHeaders).forEach(([k, v]) => {
        if (v) h[k] = v;
      });
    }
    return fetch(url, { headers: h });
  };

  const hadAccess = Boolean(tokens.access);
  let res = await doFetch().catch(() => null);
  if (res && res.status === 401 && (hadAccess || Boolean(tokens.refresh))) {
    if (await tryRefresh()) {
      res = await doFetch().catch(() => null);
    } else if (hadAccess) {
      handleRevokedAuth();
    }
  }
  if (!res) throw new ApiError(0, "We couldn't reach the Arrow Ventures store.");
  if (!res.ok) {
    if (res.status === 429) throw new ApiError(429, rateLimitMessage(res));
    if (res.status === 401) throw new ApiError(401, 'Unauthorized. Please sign in or use the guest order token from checkout.');
    if (res.status === 403) throw new ApiError(403, 'You do not have permission to download this file.');
    throw new ApiError(res.status, 'Download failed. Please try again.');
  }
  const disposition = res.headers.get('Content-Disposition') ?? '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const blob = await res.blob();
  return {
    blob,
    contentType: res.headers.get('Content-Type') ?? blob.type,
    filename: match?.[1]
  };
}

async function downloadBlob(
  path: string,
  query: Record<string, QueryValue>,
  filename: string,
  accept: string,
  extraHeaders?: Record<string, string>
) {
  const { blob, filename: serverFilename } = await fetchAuthorizedBlob(path, query, accept, extraHeaders);
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = serverFilename || filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 2000);
}

/**
 * Downloads an order invoice PDF.
 * - Authenticated users use GET /api/orders/{id}/invoice/ with Bearer JWT.
 * - Guests MUST use GET /api/orders/by-number/{order_number}/invoice/ with X-Guest-Order-Token header.
 */
export function downloadInvoice(orderId: number, orderNumber: string, guestOrderToken?: string | null): Promise<void> {
  if (tokens.access) {
    return downloadBlob(`/api/orders/${orderId}/invoice/`, {}, `Invoice_${orderNumber}.pdf`, 'application/pdf');
  }
  const token = guestOrderToken ?? getGuestOrderToken(orderNumber);
  if (!token) {
    return Promise.reject(
      new ApiError(
        401,
        'Guest invoice downloads require the secure order token issued during checkout in this browser.'
      )
    );
  }
  return downloadBlob(
    `/api/orders/by-number/${encodeURIComponent(orderNumber)}/invoice/`,
    {},
    `Invoice_${orderNumber}.pdf`,
    'application/pdf',
    { 'X-Guest-Order-Token': token }
  );
}

export function downloadBankSlip(
  paymentId: number,
  fallbackFilename = `bank-slip-${paymentId}`,
  guestOrderToken?: string | null
): Promise<void> {
  return downloadBlob(
    `/api/payments/${paymentId}/bank-slip/`,
    {},
    fallbackFilename,
    '*/*',
    guestOrderToken ? { 'X-Guest-Order-Token': guestOrderToken } : undefined
  );
}

export async function fetchBankSlipObjectUrl(
  paymentId: number,
  guestOrderToken?: string | null
): Promise<{ url: string; contentType: string; isPdf: boolean }> {
  const { blob, contentType, filename } = await fetchAuthorizedBlob(
    `/api/payments/${paymentId}/bank-slip/`,
    {},
    '*/*',
    guestOrderToken ? { 'X-Guest-Order-Token': guestOrderToken } : undefined
  );
  const isPdf = /pdf/i.test(contentType) || /\.pdf$/i.test(filename ?? '');
  return { url: URL.createObjectURL(blob), contentType, isPdf };
}

export function downloadReportCsv(slug: string, range?: Record<string, string>): Promise<void> {
  const filename =
    range?.start_date || range?.end_date
      ? `${slug}_${range.start_date ?? ''}_${range.end_date ?? ''}.csv`
      : `${slug}_report.csv`;
  return downloadBlob(
    `/api/admin/reports/${slug}/`,
    { ...(range ?? {}), export: 'csv' },
    filename,
    'text/csv'
  );
}
