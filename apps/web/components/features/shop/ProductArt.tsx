'use client';

import type { Product } from '@nexs/core';
import { GarmentArt } from '@/components/brand/GarmentArt';
import { Knot } from '@/components/brand/Knot';
import { useShop } from './ShopProvider';

type Props = { product: Product; colorwayId?: string; className?: string };

/** The product picture for one colourway: placeholder art until the product has photos. */
export function ProductArt({ product, colorwayId, className }: Props) {
  const { yarnById } = useShop();
  const colorway = product.data.colorways.find((c) => c.id === colorwayId) ?? product.data.colorways[0];
  const hex = colorway ? yarnById.get(colorway.yarnId)?.hex : undefined;
  const art = product.data.placeholderArt;
  if (!art || !hex) return <Knot className={className} />;
  return <GarmentArt shape={art.shape} motif={art.motif} color={hex} className={className} />;
}
