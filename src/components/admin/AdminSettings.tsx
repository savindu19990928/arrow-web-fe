import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api } from '../../utils/api';
import { errorMessage } from '../../utils/apiError';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../contexts/AuthContext';
import { Spinner } from '../ui/Spinner';
import { ErrorState } from '../ui/ErrorState';
import { AdminBankSettings } from './AdminBankSettings';
import type { DeliveryPricingPolicy, OnlinePaymentSettings } from '../../types/api';

export function AdminSettings() {
  const { isAdmin } = useAuth();

  const {
    data: deliveryData,
    loading: deliveryLoading,
    error: deliveryError,
    reload: reloadDelivery
  } = useApi(() => api<DeliveryPricingPolicy>('/api/admin/orders/delivery-pricing/'));
  const [deliveryForm, setDeliveryForm] = useState<DeliveryPricingPolicy>({
    free_delivery_threshold_lkr: '100000.00',
    standard_fee_lkr: '2500.00',
    colombo_eta_days: 2,
    outstation_eta_days: 4
  });
  const [savingDelivery, setSavingDelivery] = useState(false);

  const {
    data: paymentData,
    loading: paymentLoading,
    error: paymentError,
    reload: reloadPayments
  } = useApi(() => api<OnlinePaymentSettings>('/api/admin/payments/online-settings/'));
  const [paymentForm, setPaymentForm] = useState<OnlinePaymentSettings>({
    enabled: true,
    payhere_enabled: true
  });
  const [savingPayments, setSavingPayments] = useState(false);

  useEffect(() => {
    if (deliveryData) setDeliveryForm(deliveryData);
  }, [deliveryData]);

  useEffect(() => {
    if (paymentData) {
      setPaymentForm({
        enabled: paymentData.enabled,
        payhere_enabled: paymentData.payhere_enabled
      });
    }
  }, [paymentData]);

  const saveDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSavingDelivery(true);
    try {
      await api('/api/admin/orders/delivery-pricing/', {
        method: 'PUT',
        body: {
          free_delivery_threshold_lkr: String(deliveryForm.free_delivery_threshold_lkr),
          standard_fee_lkr: String(deliveryForm.standard_fee_lkr),
          colombo_eta_days: Number(deliveryForm.colombo_eta_days),
          outstation_eta_days: Number(deliveryForm.outstation_eta_days)
        }
      });
      toast.success('Delivery pricing policy updated.');
      reloadDelivery();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingDelivery(false);
    }
  };

  const savePayments = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSavingPayments(true);
    try {
      await api('/api/admin/payments/online-settings/', {
        method: 'PUT',
        body: {
          enabled: paymentForm.enabled,
          payhere_enabled: paymentForm.payhere_enabled
        }
      });
      toast.success('Online payment settings updated.');
      reloadPayments();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingPayments(false);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-line bg-surface/50 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Delivery Pricing &amp; ETA</h2>
            <p className="text-sm text-muted">
              {isAdmin
                ? 'Configure islandwide free-delivery thresholds, standard fees, and ETA windows.'
                : 'Read-only view. Only administrators can modify delivery pricing.'}
            </p>
          </div>
        </div>
        {deliveryLoading ? (
          <Spinner />
        ) : deliveryError ? (
          <ErrorState message={deliveryError} onRetry={reloadDelivery} />
        ) : (
          <form onSubmit={saveDelivery} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="dp-thresh" className="label">Free delivery threshold (LKR)</label>
              <input
                id="dp-thresh"
                type="number"
                min="0"
                step="0.01"
                className="input"
                disabled={!isAdmin}
                value={deliveryForm.free_delivery_threshold_lkr}
                onChange={(e) => setDeliveryForm((f) => ({ ...f, free_delivery_threshold_lkr: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="dp-fee" className="label">Standard delivery fee (LKR)</label>
              <input
                id="dp-fee"
                type="number"
                min="0"
                step="0.01"
                className="input"
                disabled={!isAdmin}
                value={deliveryForm.standard_fee_lkr}
                onChange={(e) => setDeliveryForm((f) => ({ ...f, standard_fee_lkr: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="dp-col" className="label">Colombo ETA (days)</label>
              <input
                id="dp-col"
                type="number"
                min="1"
                step="1"
                className="input"
                disabled={!isAdmin}
                value={deliveryForm.colombo_eta_days}
                onChange={(e) => setDeliveryForm((f) => ({ ...f, colombo_eta_days: Number(e.target.value) }))}
              />
            </div>
            <div>
              <label htmlFor="dp-out" className="label">Outstation ETA (days)</label>
              <input
                id="dp-out"
                type="number"
                min="1"
                step="1"
                className="input"
                disabled={!isAdmin}
                value={deliveryForm.outstation_eta_days}
                onChange={(e) => setDeliveryForm((f) => ({ ...f, outstation_eta_days: Number(e.target.value) }))}
              />
            </div>
            {isAdmin && (
              <div className="sm:col-span-2 lg:col-span-4">
                <button type="submit" className="btn-primary !px-5 !py-2.5 !text-sm" disabled={savingDelivery}>
                  {savingDelivery ? 'Saving…' : 'Save delivery pricing'}
                </button>
              </div>
            )}
          </form>
        )}
      </section>

      <section className="rounded-2xl border border-line bg-surface/50 p-5 sm:p-6">
        <div>
          <h2 className="text-xl font-bold">Online Payment Gateways</h2>
          <p className="text-sm text-muted">
            {isAdmin
              ? 'Toggle online gateways globally or individually. Direct Bank Transfer always stays enabled.'
              : 'Read-only view. Only administrators can change gateway availability.'}
          </p>
        </div>
        {paymentLoading ? (
          <Spinner />
        ) : paymentError ? (
          <ErrorState message={paymentError} onRetry={reloadPayments} />
        ) : (
          <form onSubmit={savePayments} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {([
                { key: 'enabled', label: 'Master Online Payments' },
                { key: 'payhere_enabled', label: 'PayHere' }
              ] as const).map((item) => (
                <label key={item.key} className="flex items-center gap-2.5 rounded-xl border border-line bg-white px-3.5 py-3 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-ink"
                    disabled={!isAdmin}
                    checked={paymentForm[item.key]}
                    onChange={(e) => setPaymentForm((p) => ({ ...p, [item.key]: e.target.checked }))}
                  />
                  <span className="font-medium">{item.label}</span>
                </label>
              ))}
            </div>
            {isAdmin && (
              <button type="submit" className="btn-primary !px-5 !py-2.5 !text-sm" disabled={savingPayments}>
                {savingPayments ? 'Saving…' : 'Save payment settings'}
              </button>
            )}
          </form>
        )}
      </section>

      <section className="rounded-2xl border border-line bg-surface/50 p-5 sm:p-6">
        <AdminBankSettings />
      </section>
    </div>
  );
}
