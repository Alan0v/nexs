import { useCallback, useEffect, useState } from 'react';
import type { RegionId } from '@nexs/config';
import type { CartData, CheckoutQuote } from '@nexs/core';
import { quoteAction } from '@/lib/server/checkout-actions';

type Result = { key: string; quote: CheckoutQuote | null };

export type QuoteState = {
  /** The latest price that came back. Kept while a newer one loads, so the summary does not flash empty. */
  quote: CheckoutQuote | null;
  status: 'loading' | 'ready' | 'error';
  retry: () => void;
};

/**
 * The server's price for the bag in a region. It is asked again whenever the bag or region changes;
 * an answer for an older bag or region is dropped. An empty bag has nothing to price, so the last
 * quote is left alone (the page is about to show the empty state).
 */
export function useQuote(cart: CartData, regionId: RegionId): QuoteState {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [latest, setLatest] = useState<CheckoutQuote | null>(null);
  const key = `${regionId}|${attempt}|${JSON.stringify(cart.lines)}`;
  const empty = cart.lines.length === 0;

  useEffect(() => {
    if (empty) return;
    let current = true;
    const settle = (quote: CheckoutQuote | null) => {
      if (!current) return;
      setResult({ key, quote });
      if (quote) setLatest(quote);
    };
    quoteAction(cart, regionId).then(settle, () => settle(null));
    return () => {
      current = false;
    };
  }, [cart, regionId, key, empty]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const status = result?.key !== key ? 'loading' : result.quote ? 'ready' : 'error';
  return { quote: latest, status, retry };
}
