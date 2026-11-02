import { z } from 'zod';
import { localeCodeSchema, regionIdSchema } from '@nexs/config';
import { stitchDesignDataSchema } from '@nexs/stitch';
import { DomainError } from './errors';
import { moneySchema } from './money';
import { secretEquals } from './secret';

export const customRequestStatusSchema = z.enum([
  'submitted',
  'reviewing',
  'quoted',
  'accepted',
  'in_production',
  'shipped',
  'delivered',
  'declined',
  'cancelled',
]);
export type CustomRequestStatus = z.infer<typeof customRequestStatusSchema>;

/**
 * A custom piece is not sold at a fixed price: the shop reviews the design, quotes, and only
 * makes it once the shopper accepts. Declining or cancelling is possible until production starts.
 */
const TRANSITIONS: Record<CustomRequestStatus, readonly CustomRequestStatus[]> = {
  submitted: ['reviewing', 'declined', 'cancelled'],
  reviewing: ['quoted', 'declined', 'cancelled'],
  quoted: ['accepted', 'declined', 'cancelled'],
  accepted: ['in_production', 'cancelled'],
  in_production: ['shipped'],
  shipped: ['delivered'],
  delivered: [],
  declined: [],
  cancelled: [],
};

export const MAX_REFERENCES = 4;
export const MAX_REFERENCE_BYTES = 5 * 1024 * 1024;
export const referenceContentTypeSchema = z.enum(['image/jpeg', 'image/png', 'image/webp']);

export const customRequestDataSchema = z.object({
  id: z.string().min(1),
  number: z.string().regex(/^CR-\d{6}$/),
  trackingToken: z.string().min(20),
  status: customRequestStatusSchema,
  locale: localeCodeSchema,
  regionId: regionIdSchema,
  /** The shop piece the design started from, if any. */
  baseProductId: z.string().min(1).optional(),
  design: stitchDesignDataSchema,
  notes: z.string().trim().max(1000).optional(),
  /** Inspiration photos, stored by FileStorage under these keys. */
  references: z
    .array(z.object({ key: z.string().regex(/^references\/[\w-]+\.(jpg|png|webp)$/), contentType: referenceContentTypeSchema, bytes: z.number().int().positive() }))
    .max(MAX_REFERENCES),
  contact: z.object({
    name: z.string().trim().min(2).max(80),
    phone: z.string().regex(/^\+[1-9]\d{7,14}$/),
    email: z.email().optional(),
  }),
  quote: z.object({ price: moneySchema, note: z.string().max(500).optional() }).optional(),
  history: z.array(z.object({ status: customRequestStatusSchema, at: z.iso.datetime() })).min(1),
});
export type CustomRequestData = z.infer<typeof customRequestDataSchema>;

export class CustomRequest {
  private constructor(readonly data: CustomRequestData) {}

  static fromData(data: unknown): CustomRequest {
    return new CustomRequest(customRequestDataSchema.parse(data));
  }

  static submit(input: Omit<CustomRequestData, 'status' | 'history' | 'quote'>, at: Date): CustomRequest {
    return CustomRequest.fromData({ ...input, status: 'submitted', history: [{ status: 'submitted', at: at.toISOString() }] });
  }

  get number() {
    return this.data.number;
  }
  get status() {
    return this.data.status;
  }

  isTrackedBy(token: string): boolean {
    return secretEquals(this.data.trackingToken, token);
  }

  canMoveTo(next: CustomRequestStatus): boolean {
    return TRANSITIONS[this.data.status].includes(next);
  }

  moveTo(next: CustomRequestStatus, at: Date): CustomRequest {
    if (!this.canMoveTo(next)) {
      throw new DomainError('bad_status_change', `Request ${this.number} cannot go from ${this.status} to ${next}`);
    }
    return new CustomRequest({ ...this.data, status: next, history: [...this.data.history, { status: next, at: at.toISOString() }] });
  }

  /** The shop's price for this piece. Only while reviewing. */
  withQuote(quote: NonNullable<CustomRequestData['quote']>, at: Date): CustomRequest {
    const moved = this.moveTo('quoted', at);
    return CustomRequest.fromData({ ...moved.data, quote });
  }
}
