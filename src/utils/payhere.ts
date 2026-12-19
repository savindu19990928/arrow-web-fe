import type { PayHereCheckoutParams } from '../types/api';

const PAYHERE_SDK_SRC = 'https://www.payhere.lk/lib/payhere.js';

interface PayHerePaymentPayload {
  sandbox: boolean;
  merchant_id: string;
  return_url: string;
  cancel_url: string;
  notify_url: string;
  order_id: string;
  items: string;
  currency: string;
  amount: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  hash: string;
  [key: string]: string | boolean | undefined;
}

interface PayHereSdk {
  startPayment: (payment: PayHerePaymentPayload) => void;
  onCompleted: ((orderId: string) => void) | null;
  onDismissed: (() => void) | null;
  onError: ((error: string) => void) | null;
}

declare global {
  interface Window {
    payhere?: PayHereSdk;
  }
}

let sdkPromise: Promise<PayHereSdk> | null = null;

/** Load the official PayHere JavaScript SDK once and resolve with `window.payhere`. */
export function loadPayHereSdk(): Promise<PayHereSdk> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('PayHere SDK is only available in the browser.'));
  }
  if (window.payhere) {
    return Promise.resolve(window.payhere);
  }
  if (sdkPromise) {
    return sdkPromise;
  }

  sdkPromise = new Promise<PayHereSdk>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-payhere-sdk]');
    if (existing) {
      const onLoad = () => {
        if (window.payhere) {
          resolve(window.payhere);
        } else {
          sdkPromise = null;
          reject(new Error('PayHere SDK loaded without exposing window.payhere.'));
        }
      };
      const onError = () => {
        sdkPromise = null;
        reject(new Error('Failed to load PayHere SDK.'));
      };
      existing.addEventListener('load', onLoad, { once: true });
      existing.addEventListener('error', onError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = PAYHERE_SDK_SRC;
    script.async = true;
    script.dataset.payhereSdk = 'true';
    script.onload = () => {
      if (window.payhere) {
        resolve(window.payhere);
      } else {
        sdkPromise = null;
        reject(new Error('PayHere SDK loaded without exposing window.payhere.'));
      }
    };
    script.onerror = () => {
      sdkPromise = null;
      reject(new Error('Failed to load PayHere SDK.'));
    };
    document.head.appendChild(script);
  });

  return sdkPromise;
}

/** Fallback HTML POST form submission if the PayHere JS SDK script cannot be loaded. */
export function submitPayHereFormFallback(checkoutUrl: string, params: PayHereCheckoutParams): void {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = checkoutUrl;
  form.style.display = 'none';

  Object.entries(params).forEach(([name, value]) => {
    if (value === undefined || value === null) return;
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = String(value);
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
  form.remove();
}

export interface OpenPayHereOptions {
  sandbox: boolean;
  params: PayHereCheckoutParams;
  checkoutUrl?: string;
  onCompleted: (orderId: string) => void;
  onDismissed: () => void;
  onError: (error: string) => void;
}

/**
 * Opens PayHere Onsite Checkout via `payhere.startPayment`.
 * Falls back to a hidden POST form redirect when the SDK script cannot be loaded.
 */
export async function openPayHereCheckout(opts: OpenPayHereOptions): Promise<'modal' | 'redirect'> {
  try {
    const payhere = await loadPayHereSdk();
    payhere.onCompleted = (orderId: string) => opts.onCompleted(orderId);
    payhere.onDismissed = () => opts.onDismissed();
    payhere.onError = (error: string) => opts.onError(error);
    // Preserve server-signed fields verbatim (merchant_id, order_id, amount, currency, hash).
    payhere.startPayment({
      ...opts.params,
      sandbox: opts.sandbox
    });
    return 'modal';
  } catch (err) {
    if (opts.checkoutUrl) {
      submitPayHereFormFallback(opts.checkoutUrl, opts.params);
      return 'redirect';
    }
    throw err;
  }
}
