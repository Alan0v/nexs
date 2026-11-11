'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { RegionId } from '@nexs/config';
import { useCartHydrated, useCartStore } from '@/lib/stores/cart-store';
import { CheckoutForm } from './CheckoutForm';
import { EmptyBag } from './EmptyBag';
import { OrderSummary } from './OrderSummary';
import { useQuote } from './use-quote';

/** The interactive part of checkout: the form beside a server-priced summary of the saved bag. */
export function CheckoutView({ regionId }: { regionId: RegionId }) {
  const t = useTranslations('checkout');
  const hydrated = useCartHydrated();
  const cart = useCartStore((s) => s.cart);
  const state = useQuote(cart, regionId);
  // Once the order is placed the bag is emptied; keep the form on screen until the page changes.
  const [placed, setPlaced] = useState(false);

  // The bag lives in localStorage, so until it is read an empty bag would be a false alarm.
  if (!hydrated) return <p role="status" className="py-10 text-muted">{t('loading')}</p>;
  if (cart.lines.length === 0 && !placed) return <EmptyBag />;

  const { quote, status, refresh } = state;
  const orderable = status === 'ready' && !!quote && quote.regionId === regionId && quote.lines.length > 0 && quote.unavailable.length === 0;

  return (
    <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-start gap-[clamp(24px,4vw,56px)] max-[900px]:grid-cols-1">
      <CheckoutForm regionId={regionId} quote={quote} orderable={orderable} onPlaced={() => setPlaced(true)} onRefreshQuote={refresh} />
      <OrderSummary state={state} />
    </div>
  );
}
