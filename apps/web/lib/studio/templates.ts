import type { Product } from '@nexs/core';
import { TEMPLATE_IDS, type TemplateId } from '@nexs/stitch';
import type { GarmentShape } from '@/components/brand/garment-shapes';

/**
 * The illustration for each blank garment. There is no sweater drawing yet, so it borrows the
 * cardigan's shape with a motif that has no placket line.
 */
export const TEMPLATE_ART: Record<TemplateId, { shape: GarmentShape; motif: string }> = {
  sweater: { shape: 'cardigan', motif: 'plain' },
  cardigan: { shape: 'cardigan', motif: 'bobble' },
  top: { shape: 'top', motif: 'shell' },
  vest: { shape: 'vest', motif: 'picot' },
  tote: { shape: 'tote', motif: 'granny' },
  beanie: { shape: 'beanie', motif: 'pompom' },
};

export const isTemplateId = (value: unknown): value is TemplateId => TEMPLATE_IDS.some((id) => id === value);

/** The engine template a shop piece is built on. Art shapes and template ids share their names. */
export function templateForProduct(product: Product): TemplateId {
  const shape = product.data.placeholderArt?.shape;
  return shape && isTemplateId(shape) ? shape : 'cardigan';
}

/** A shop piece starts in the yarn of its first colourway. */
export const baseYarnOf = (product: Product): string => product.data.colorways[0]!.yarnId;

/** The yarn each blank garment is drawn in on the start step, from the brand palette. */
export const TEMPLATE_YARN: Record<TemplateId, string> = {
  sweater: 'midnight',
  cardigan: 'rose',
  top: 'gold',
  vest: 'coal',
  tote: 'midnight',
  beanie: 'rose-light',
};
