import React from 'react';
import { CheckIcon, XCircleIcon } from 'lucide-react';
import type { OrderStatus } from '../../types/api';

const steps: {status: OrderStatus;label: string;}[] = [
{ status: 'PENDING', label: 'Placed' },
{ status: 'CONFIRMED', label: 'Confirmed' },
{ status: 'PROCESSING', label: 'Processing' },
{ status: 'PACKED', label: 'Packed' },
{ status: 'IN_TRANSIT', label: 'In transit' },
{ status: 'DELIVERED', label: 'Delivered' }];


export function OrderTimeline({ status }: {status: OrderStatus;}) {
  if (['CANCELLED', 'RETURNED', 'REFUNDED'].includes(status)) {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-surface p-4 text-sm font-medium">
        <XCircleIcon className="h-5 w-5 text-muted" aria-hidden="true" />
        This order was {status.toLowerCase()}.
      </div>);

  }
  const normalizedStatus: OrderStatus = status === 'HANDED_OVER' ? 'IN_TRANSIT' : status;
  const current = steps.findIndex((s) => s.status === normalizedStatus);

  return (
    <ol className="flex flex-col sm:grid sm:grid-cols-6 sm:gap-1" aria-label="Order progress">
      {steps.map((s, i) => {
        const done = i <= current;
        return (
          <li key={s.status} className="relative flex items-start gap-3 pb-5 last:pb-0 sm:flex-col sm:items-center sm:gap-0 sm:pb-0 sm:text-center" aria-current={i === current ? 'step' : undefined}>
            {i < steps.length - 1 && (
              <span aria-hidden="true" className={`absolute bottom-0 left-[13px] top-7 w-0.5 sm:hidden ${i < current ? 'bg-ink' : 'bg-line'}`} />
            )}
            <div className="flex shrink-0 items-center sm:w-full">
              <span className={`hidden h-0.5 flex-1 sm:block ${i === 0 ? 'opacity-0' : done ? 'bg-ink' : 'bg-line'}`} />
              <span className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${done ? 'border-ink bg-ink text-white' : 'border-line bg-white text-muted'}`}>
                {done ? <CheckIcon className="h-3.5 w-3.5" aria-hidden="true" /> : <span className="text-[11px] font-semibold">{i + 1}</span>}
              </span>
              <span className={`hidden h-0.5 flex-1 sm:block ${i === steps.length - 1 ? 'opacity-0' : i < current ? 'bg-ink' : 'bg-line'}`} />
            </div>
            <span className={`pt-1 text-sm font-medium leading-tight sm:mt-2 sm:pt-0 sm:text-xs ${done ? 'text-ink' : 'text-muted'}`}>{s.label}</span>
          </li>);

      })}
    </ol>);

}