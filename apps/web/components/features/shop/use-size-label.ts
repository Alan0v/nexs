import { useCallback } from 'react';
import { useTranslations } from 'next-intl';
import type { Size } from '@nexs/core';

/** "OS" is shown as "One size"; letter sizes are shown as they are. */
export function useSizeLabel() {
  const t = useTranslations('product');
  return useCallback((size: Size) => (size === 'OS' ? t('oneSize') : size), [t]);
}
