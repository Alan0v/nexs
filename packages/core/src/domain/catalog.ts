import { z } from 'zod';
import { currencyCodeSchema, type CurrencyCode } from '@nexs/config';
import { localizedTextSchema } from './localized';
import { Money } from './money';

const idSchema = z.string().min(1).max(64);
const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** OS = one size (bags, hats). */
export const sizeSchema = z.enum(['XS', 'S', 'M', 'L', 'XL', 'OS']);
export type Size = z.infer<typeof sizeSchema>;
export const SIZES: readonly Size[] = sizeSchema.options;

export const categorySchema = z.object({
  id: idSchema,
  slug: slugSchema,
  name: localizedTextSchema,
  rank: z.number().int(),
});
export type Category = z.infer<typeof categorySchema>;

/** A yarn colour the makers stock. Colourways and the studio palette both point at yarns. */
export const yarnSchema = z.object({
  id: idSchema,
  name: localizedTextSchema,
  hex: z.string().regex(/^#[0-9a-f]{6}$/i),
  material: localizedTextSchema,
});
export type Yarn = z.infer<typeof yarnSchema>;

export const productBadgeSchema = z.enum(['new', 'made_to_order', 'one_of_a_kind']);
export type ProductBadge = z.infer<typeof productBadgeSchema>;

export const productDataSchema = z.object({
  id: idSchema,
  slug: slugSchema,
  categoryId: idSchema,
  name: localizedTextSchema,
  description: localizedTextSchema,
  material: localizedTextSchema,
  /** Price per currency in minor units. A product without a price in a region's currency is not sold there. */
  prices: z.partialRecord(currencyCodeSchema, z.number().int().nonnegative()),
  /** `image` is that colourway's picture; without one the product falls back to `placeholderArt`. */
  colorways: z
    .array(z.object({ id: idSchema, yarnId: idSchema, image: z.string().min(1).optional(), alt: localizedTextSchema.optional() }))
    .min(1),
  sizes: z.array(sizeSchema).min(1),
  /** Whether "made to my measurements" is offered (goes through a custom request, not the cart). */
  customSizing: z.boolean(),
  badges: z.array(productBadgeSchema),
  /** Close-ups and worn shots. `colorwayId` says which colourway a picture shows; without it, it suits every one. */
  images: z.array(z.object({ src: z.string().min(1), alt: localizedTextSchema, colorwayId: idSchema.optional() })),
  /** Illustration used until product photography exists. Remove once every product has images. */
  placeholderArt: z
    .object({ shape: z.enum(['cardigan', 'top', 'vest', 'tote', 'beanie']), motif: z.string().min(1) })
    .optional(),
  /** Shown on the home cover when set, in this colourway; lower `order` comes first. The admin picks these. */
  spotlight: z.object({ order: z.number().int(), colorwayId: idSchema }).optional(),
  status: z.enum(['draft', 'active', 'archived']),
  /** Lower comes first in "featured" order. */
  rank: z.number().int(),
});
export type ProductData = z.infer<typeof productDataSchema>;

export class Product {
  private constructor(readonly data: ProductData) {}

  static fromData(data: unknown): Product {
    return new Product(productDataSchema.parse(data));
  }

  get id() {
    return this.data.id;
  }
  get slug() {
    return this.data.slug;
  }

  get isPurchasable(): boolean {
    return this.data.status === 'active';
  }

  priceIn(currency: CurrencyCode): Money | null {
    const amount = this.data.prices[currency];
    return amount === undefined ? null : Money.of(amount, currency);
  }

  hasSize(size: Size): boolean {
    return this.data.sizes.includes(size);
  }

  hasColorway(colorwayId: string): boolean {
    return this.data.colorways.some((c) => c.id === colorwayId);
  }

  get defaultColorwayId(): string {
    // productDataSchema guarantees at least one colourway.
    return this.data.colorways[0]!.id;
  }
}
