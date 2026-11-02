'use client';

import { useRef } from 'react';
import { useTranslations } from 'next-intl';
import { getRegion, regions } from '@nexs/config';
import { PinIcon } from '@/components/ui/icons';
import { useSetRegion } from '@/lib/shop/use-set-region';
import { useDetailsDismiss } from './use-details-dismiss';

/** Region dropdown beside the language menu. The region decides currency, shipping and payment options. */
export function RegionMenu() {
  const t = useTranslations('regions');
  const { regionId, setRegion, pending } = useSetRegion();
  const root = useRef<HTMLDetailsElement>(null);
  useDetailsDismiss(root);
  const { currency } = getRegion(regionId);

  return (
    <details ref={root} className="group relative max-[640px]:hidden" aria-busy={pending}>
      <summary
        aria-label={`${t('label')}: ${t(regionId)} (${currency})`}
        data-testid="region-menu"
        className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full px-3 py-[9px] text-[.85rem] font-semibold hover:bg-sunk group-open:bg-sunk [&::-webkit-details-marker]:hidden"
      >
        <PinIcon className="size-[18px]" />
        <span className="max-[1100px]:hidden">{t(regionId)}</span>
        <span className="text-muted tabular-nums">{currency}</span>
      </summary>
      <ul className="absolute end-0 top-[calc(100%+6px)] z-[5] grid min-w-[220px] gap-0.5 rounded-[14px] border border-line bg-bg p-1.5 shadow-[0_18px_40px_-20px_rgb(0_0_0/.35)]">
        {regions.map(({ id, currency: code }) => (
          <li key={id}>
            <button
              type="button"
              aria-current={id === regionId ? 'true' : undefined}
              onClick={() => {
                setRegion(id);
                root.current?.removeAttribute('open');
              }}
              className="flex w-full justify-between gap-4 rounded-[10px] border-0 bg-transparent px-3 py-2.5 text-start hover:bg-sunk aria-[current=true]:font-semibold"
            >
              <span>{t(id)}</span>
              <span className="text-muted tabular-nums">{code}</span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
