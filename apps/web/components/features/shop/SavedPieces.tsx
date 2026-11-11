'use client';

import { useTranslations } from 'next-intl';
import { Spot } from '@/components/brand/Spot';
import { ButtonLink } from '@/components/ui/Button';
import { useWishStore } from '@/lib/stores/wish-store';
import { ProductCard } from './ProductCard';
import { useShop } from './ShopProvider';

/** The shopper's saved pieces. They live in this browser until customer accounts exist. */
export function SavedPieces() {
  const t = useTranslations('saved');
  const ids = useWishStore((s) => s.ids);
  const { productById } = useShop();
  const pieces = ids.flatMap((id) => productById.get(id) ?? []);

  return (
    <section className="wrap min-h-[50dvh] py-[clamp(32px,5vw,64px)]">
      <h1 className="mb-7 text-[clamp(2rem,4vw,3.2rem)] leading-none">{t('title')}</h1>
      {pieces.length === 0 ? (
        <div className="grid justify-items-center gap-3 py-10 text-center" data-testid="saved-empty">
          <Spot name="state-saved" live className="w-40" />
          <p className="text-[1.15rem] font-semibold">{t('empty')}</p>
          <p className="max-w-[40ch] text-muted">{t('body')}</p>
          <ButtonLink variant="stitch" href="/shop" className="mt-2">
            {t('browse')}
          </ButtonLink>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-x-5 gap-y-[34px] max-[1080px]:grid-cols-3 max-[640px]:grid-cols-2 max-[640px]:gap-x-3 max-[640px]:gap-y-6" data-testid="saved-grid">
          {pieces.map((product) => (
            <ProductCard key={product.id} product={product} headingAs="h2" />
          ))}
        </div>
      )}
    </section>
  );
}
