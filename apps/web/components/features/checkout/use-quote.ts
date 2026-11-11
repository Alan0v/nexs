import { useCallback, useEffect, useState } from 'react';
import type { RegionId } from '@nexs/config';
import type { CartData, CheckoutQuote } from '@nexs/core';
import { quoteAction } from '@/lib/server/checkout-actions';

type Result = { key: string; quote: CheckoutQuote | null };

export type QuoteState = {
  /** The latest price that came back for the active region, or null on region switch / error. */
  quote: CheckoutQuote | null;
  status: 'loading' | 'ready' | 'error';
  retry: () => void;
  refresh: () => void;
};

/**
 * The server's price for the bag in a region. It is asked again whenever the bag or region changes;
 * an answer for an older bag or region is dropped, and stale quotes from a previous region or a
 * failed fetch are never shown alongside the current form or error state.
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
  const status = empty ? 'ready' : result?.key !== key ? 'loading' : result.quote ? 'ready' : 'error';
  const sameRegionLatest = latest?.regionId === regionId ? latest : null;
  const quote = status === 'error' ? null : result?.key === key ? result.quote : sameRegionLatest;
  return { quote, status, retry, refresh: retry };
}
