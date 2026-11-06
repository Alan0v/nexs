'use client';

import type { CSSProperties } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { LocaleCode } from '@nexs/config';
import { Ball } from '@/components/brand/paper-parts';
import { ArrowIcon } from '@/components/ui/icons';
import { useShop } from '@/components/features/shop/ShopProvider';
import { Link } from '@/i18n/navigation';
import { formatCount } from '@/lib/format';
import { inkFor } from '@/lib/shop/color';
import { useShopText } from '@/lib/shop/use-shop-text';

/** A row of yarn balls, one per colour in the drop, each opening the shop filtered to it. */
export function YarnRail() {
  const t = useTranslations('home');
  const locale = useLocale() as LocaleCode;
  const { products, yarns } = useShop();
  const { text } = useShopText();
  const inStock = yarns
    .map((yarn) => ({ yarn, count: products.filter((p) => p.data.colorways.some((c) => c.yarnId === yarn.id)).length }))
    .filter(({ count }) => count > 0);

  return (
    <section className="wrap pb-[clamp(48px,7vw,96px)]">
      <h2 className="mb-7 text-[clamp(2rem,4vw,3.2rem)] leading-none">{t('yarnTitle')}</h2>
      <ul className="grid grid-cols-6 gap-3 max-[820px]:grid-cols-3">
        {inStock.map(({ yarn, count }) => (
          <li key={yarn.id}>
            <Link href={{ pathname: '/shop', query: { colour: yarn.id } }} className="group grid justify-items-center gap-2 rounded-[20px] p-3 text-center no-underline transition-colors duration-300 hover:bg-sunk" data-yarn={yarn.id}>
              <svg viewBox="0 0 240 240" aria-hidden="true" className="pi w-full max-w-[150px] transition-transform duration-500 ease-expo group-hover:-translate-y-1.5" style={{ '--pa': yarn.hex, '--pa-ink': inkFor(yarn.hex) } as CSSProperties}>
                <Ball cx={120} cy={120} r={92} roll />
              </svg>
              <span className="font-semibold">{text(yarn.name)}</span>
              <small className="inline-flex items-center gap-1 text-muted">
                {t('pieces', { count, label: formatCount(count, locale) })}
                <ArrowIcon className="size-3.5" />
              </small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
