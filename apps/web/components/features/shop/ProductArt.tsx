'use client';

import Image, { type ImageLoader } from 'next/image';
import type { Product } from '@nexs/core';
import { GarmentArt } from '@/components/brand/GarmentArt';
import { Knot } from '@/components/brand/Knot';
import { useShop } from './ShopProvider';

/** Photos are already compressed, in a full size and a `-480` size, so the server never has to resize one. */
export const photoLoader: ImageLoader = ({ src, width }) => (width <= 480 ? src.replace('.webp', '-480.webp') : src) + `?w=${width}`;

type Props = {
  product: Product;
  colorwayId?: string;
  /** Applies to the drawn fallback. A photo always fills its frame, which must be positioned. */
  className?: string;
  /** How wide the photo shows, so a phone loads the small size. */
  sizes?: string;
  /** Accessible description for product photos; defaults to decorative when adjacent to text. */
  alt?: string;
};

/** The picture for one colourway: its photo, or a drawn garment for a product without one. */
export function ProductArt({ product, colorwayId, className, sizes = '(max-width: 640px) 50vw, 25vw', alt = '' }: Props) {
  const { yarnById } = useShop();
  const colorway = product.data.colorways.find((c) => c.id === colorwayId) ?? product.data.colorways[0];
  if (colorway?.image) return <Image src={colorway.image} loader={photoLoader} alt={alt} fill sizes={sizes} draggable={false} className="object-cover select-none" />;
  const hex = colorway ? yarnById.get(colorway.yarnId)?.hex : undefined;
  const art = product.data.placeholderArt;
  if (!art || !hex) return <Knot weight="display" className={className} />;
  return <GarmentArt shape={art.shape} motif={art.motif} color={hex} className={className} />;
}
