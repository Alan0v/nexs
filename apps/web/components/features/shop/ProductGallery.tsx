'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Product } from '@nexs/core';
import { CloseIcon } from '@/components/ui/icons';
import { Dialog } from '@/components/ui/Dialog';
import { IconButton } from '@/components/ui/IconButton';
import { motionAllowed } from '@/lib/motion/use-motion';
import { useShopText } from '@/lib/shop/use-shop-text';
import { photoLoader, ProductArt } from './ProductArt';
import { ProductBadges } from './ProductBadges';

type Props = { product: Product; colorwayId: string; paper?: string };

/**
 * The product pictures: the chosen colourway first, then any shared detail and worn shots. They
 * swipe on a phone, and thumbnails step through them elsewhere. A picture opens large in a dialog.
 */
export function ProductGallery({ product, colorwayId, paper }: Props) {
  const t = useTranslations('product');
  const common = useTranslations('common');
  const { text } = useShopText();
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [large, setLarge] = useState<number | null>(null);
  const extras = product.data.images;
  const total = extras.length + 1;

  const show = (index: number) => {
    const slide = track.current?.children[index];
    slide?.scrollIntoView({ behavior: motionAllowed() ? 'smooth' : 'auto', block: 'nearest', inline: 'center' });
  };

  // scrollLeft runs negative in right-to-left pages.
  const onScroll = () => {
    const el = track.current;
    if (el) setActive(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
  };

  const picture = (index: number, className: string, sizes = '(max-width: 900px) 100vw, 50vw') => {
    const extra = extras[index - 1];
    return extra ? (
      <Image src={extra.src} loader={photoLoader} alt={text(extra.alt)} fill sizes={sizes} draggable={false} className="object-cover select-none" />
    ) : (
      <ProductArt product={product} colorwayId={colorwayId} className={className} sizes={sizes} />
    );
  };

  return (
    <div className="grid min-w-0 content-start gap-3 min-[901px]:sticky min-[901px]:top-[88px]">
      <div className="relative overflow-hidden rounded-[28px] transition-colors duration-500 ease-expo" style={{ backgroundColor: paper }} data-testid="gallery">
        <ProductBadges badges={product.data.badges} className="pointer-events-none absolute start-4 top-4 z-[2]" />
        <div ref={track} onScroll={onScroll} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]">
          {Array.from({ length: total }, (_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`${t('enlarge')}: ${t('picture', { n: index + 1 })}`}
              onClick={() => setLarge(index)}
              className="relative aspect-[3/4] w-full flex-none cursor-zoom-in snap-center overflow-hidden border-0 bg-transparent p-0"
            >
              {picture(index, 'w-[84%]')}
            </button>
          ))}
        </div>
      </div>
      {total > 1 ? (
        <div className="flex gap-2" role="group" aria-label={text(product.data.name)}>
          {Array.from({ length: total }, (_, index) => (
            <button
              key={index}
              type="button"
              aria-label={t('picture', { n: index + 1 })}
              aria-current={active === index}
              onClick={() => show(index)}
              data-thumb={index}
              style={{ backgroundColor: paper }}
              className="relative aspect-[3/4] w-[66px] flex-none overflow-hidden rounded-[12px] border-0 p-0 outline-2 outline-offset-2 outline-transparent aria-[current=true]:outline-coal"
            >
              {picture(index, 'w-[86%]', '66px')}
            </button>
          ))}
        </div>
      ) : null}
      <Dialog open={large !== null} onClose={() => setLarge(null)} aria-label={text(product.data.name)} style={{ backgroundColor: paper }} className="max-w-[min(900px,calc(100vw-32px))]">
        <IconButton label={common('close')} onClick={() => setLarge(null)} className="absolute end-3 top-3 z-[3] bg-bg">
          <CloseIcon />
        </IconButton>
        {large !== null ? <div className="relative mx-auto aspect-[3/4] h-[calc(100dvh-48px)] max-h-[1200px] max-w-full">{picture(large, 'w-[86%]', '100vw')}</div> : null}
      </Dialog>
    </div>
  );
}
