'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { GarmentArt } from '@/components/brand/GarmentArt';
import { Knot } from '@/components/brand/Knot';
import { ArrowIcon } from '@/components/ui/icons';
import { useShop } from '@/components/features/shop/ShopProvider';
import { Link } from '@/i18n/navigation';
import { crochetReveal } from '@/lib/motion/crochet-reveal';
import { motionAllowed, useMotion } from '@/lib/motion/use-motion';
import { inkFor } from '@/lib/shop/color';
import { tileFor } from '@/lib/shop/category-tiles';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useListingStore } from '@/lib/stores/listing-store';

const tile =
  'group grid gap-3 border-0 bg-transparent p-0 text-start no-underline';
const frame =
  'relative grid aspect-[3/4] place-items-center overflow-hidden rounded-[20px] after:absolute after:inset-2.5 after:rounded-[13px] after:border-[1.5px] after:border-dashed after:border-current/55 after:transition-[inset] after:duration-[400ms] after:ease-expo after:pointer-events-none group-hover:after:inset-1.5 group-hover:after:border-solid group-focus-visible:after:inset-1.5 group-focus-visible:after:border-solid';
const move = 'transition-transform duration-[600ms] ease-expo group-hover:-translate-y-2.5 group-hover:-rotate-3 group-hover:scale-105';
const label = 'flex items-center justify-between gap-2 font-semibold';
const arrow = 'size-[18px] transition-transform duration-300 ease-expo group-hover:translate-x-1 rtl:group-hover:-translate-x-1';

/** One tile per catalogue category (choosing one filters the grid below), plus "Your design". */
export function CategoryRail() {
  const t = useTranslations('categories');
  const { products, categories, yarnById } = useShop();
  const { text } = useShopText();
  const requestCategory = useListingStore((s) => s.requestCategory);
  const root = useRef<HTMLDivElement>(null);

  useMotion(
    () => {
      if (root.current) crochetReveal(root.current, '[data-reveal]');
    },
    { scope: root },
  );

  const choose = (id: string) => {
    requestCategory(id);
    document.getElementById('shop')?.scrollIntoView({ behavior: motionAllowed() ? 'smooth' : 'auto' });
  };

  return (
    <section className="pb-[clamp(48px,7vw,96px)]">
      <div className="wrap">
        <div className="mb-7">
          <h2 className="text-[clamp(2rem,4vw,3.2rem)] leading-none">{t('title')}</h2>
        </div>
        <div ref={root} className="grid grid-cols-6 gap-3.5 max-[1080px]:grid-cols-3 max-[640px]:grid-cols-2">
          {categories.map((category) => {
            const pieces = products.filter((p) => p.data.categoryId === category.id);
            const look = tileFor(category.slug, pieces, yarnById);
            return (
              <button key={category.id} type="button" data-reveal onClick={() => choose(category.id)} className={tile}>
                <span className={frame} style={{ backgroundColor: look?.bg, color: look ? inkFor(look.bg) : undefined }}>
                  {look?.image ? (
                    <Image src={look.image} alt="" width={900} height={900} unoptimized draggable={false} className={`h-auto w-[92%] select-none ${move}`} />
                  ) : look?.shape && look.motif ? (
                    <GarmentArt shape={look.shape} motif={look.motif} color={look.fg} className={`w-[78%] ${move}`} />
                  ) : null}
                </span>
                <span className={label}>
                  <span>{text(category.name)}</span>
                  <ArrowIcon className={arrow} />
                </span>
              </button>
            );
          })}
          <Link href="/studio" data-reveal className={tile}>
            <span className={`${frame} bg-bg text-coal shadow-[inset_0_0_0_1px_var(--color-line)]`}>
              <Knot className="w-[46%] text-accent" />
            </span>
            <span className={label}>
              <span>{t('custom')}</span>
              <ArrowIcon className={arrow} />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
