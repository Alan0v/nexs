'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { CloseIcon, SearchIcon } from '@/components/ui/icons';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { ProductArt } from '@/components/features/shop/ProductArt';
import { useShop } from '@/components/features/shop/ShopProvider';
import { tint } from '@/lib/shop/color';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useUiStore } from '@/lib/stores/ui-store';

/** Search over the catalogue (name, category, material) with live results; a pick opens the quick view. */
export function SearchDialog() {
  const t = useTranslations();
  const open = useUiStore((s) => s.searchOpen);
  const setOpen = useUiStore((s) => s.setSearchOpen);
  const openQuickView = useUiStore((s) => s.openQuickView);
  const { products, yarnById } = useShop();
  const { text, price, categoryName } = useShopText();
  const [query, setQuery] = useState('');

  const hits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [text(p.data.name), categoryName(p), text(p.data.material)].some((field) => field.toLowerCase().includes(q)),
    );
  }, [products, query, text, categoryName]);

  return (
    <Dialog open={open} onClose={() => setOpen(false)} aria-label={t('nav.search')} className="mt-[10vh] mb-auto max-w-[min(720px,calc(100vw-32px))]">
      <div className="flex items-center gap-3 border-b border-line px-[22px] py-[18px]">
        <SearchIcon />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && hits[0]) openQuickView(hits[0].id);
          }}
          autoComplete="off"
          aria-label={t('nav.search')}
          placeholder={t('nav.searchPlaceholder')}
          className="min-w-0 flex-1 border-0 bg-transparent text-xl outline-none"
        />
        <IconButton label={t('common.close')} onClick={() => setOpen(false)}>
          <CloseIcon />
        </IconButton>
      </div>
      <div aria-live="polite" className="grid max-h-[60vh] overflow-auto p-2">
        <p className="sr-only">
          {hits.length} {t('listing.resultsWord')}
        </p>
        {hits.length === 0 ? <p className="p-6 text-muted">{t('listing.noResults')}</p> : null}
        {hits.map((product) => {
          const hex = yarnById.get(product.data.colorways[0]?.yarnId ?? '')?.hex;
          return (
            <button
              key={product.id}
              type="button"
              onClick={() => openQuickView(product.id)}
              className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3.5 rounded-xl border-0 bg-transparent p-2 text-start hover:bg-sunk focus-visible:bg-sunk"
            >
              <span className="relative grid aspect-square place-items-center overflow-hidden rounded-[10px]" style={{ backgroundColor: hex ? tint(hex, 20) : undefined }}>
                <ProductArt product={product} className="w-[78%]" sizes="56px" />
              </span>
              <span>
                <b className="font-latin tracking-[-0.02em]">{text(product.data.name)}</b>
                <br />
                <span className="text-[.88rem] text-muted">{categoryName(product)}</span>
              </span>
              <span className="font-bold tabular-nums whitespace-nowrap [unicode-bidi:plaintext]">{price(product)}</span>
            </button>
          );
        })}
      </div>
    </Dialog>
  );
}
