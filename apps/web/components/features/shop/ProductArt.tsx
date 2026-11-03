'use client';

import Image from 'next/image';
import type { Product } from '@nexs/core';
import { GarmentArt } from '@/components/brand/GarmentArt';
import { Knot } from '@/components/brand/Knot';
import { cn } from '@/lib/cn';
import { useShop } from './ShopProvider';

type Props = { product: Product; colorwayId?: string; className?: string };

/** The picture for one colourway: its own image, or drawn placeholder art for a product without one. */
export function ProductArt({ product, colorwayId, className }: Props) {
  const { yarnById } = useShop();
  const colorway = product.data.colorways.find((c) => c.id === colorwayId) ?? product.data.colorways[0];
  if (colorway?.image) return <Image src={colorway.image} alt="" width={900} height={900} unoptimized draggable={false} className={cn('h-auto select-none', className)} />;
  const hex = colorway ? yarnById.get(colorway.yarnId)?.hex : undefined;
  const art = product.data.placeholderArt;
  if (!art || !hex) return <Knot className={className} />;
  return <GarmentArt shape={art.shape} motif={art.motif} color={hex} className={className} />;
}
