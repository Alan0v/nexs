import { useCallback } from 'react';
import { useLocale } from 'next-intl';
import { localize, type LocalizedText, type Product } from '@nexs/core';
import { useShop } from '@/components/features/shop/ShopProvider';

/** Catalogue text and prices in the page's language and the shopper's currency. */
export function useShopText() {
  const locale = useLocale();
  const { currency, categories } = useShop();

  const text = useCallback((value: LocalizedText) => localize(value, locale), [locale]);
  const price = useCallback((product: Product) => product.priceIn(currency)?.format(locale) ?? '', [currency, locale]);
  const categoryName = useCallback(
    (product: Product) => {
      const category = categories.find((c) => c.id === product.data.categoryId);
      return category ? localize(category.name, locale) : '';
    },
    [categories, locale],
  );

  return { locale, text, price, categoryName };
}
