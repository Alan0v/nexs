import { z } from 'zod';

export const brandSchema = z.object({
  name: z.string().min(1),
  contact: z.object({
    /** E.164, used for wa.me links and WhatsApp payment. */
    whatsapp: z.string().regex(/^\+\d{8,15}$/),
    email: z.string().email(),
  }),
});
export type BrandConfig = z.infer<typeof brandSchema>;

export const brand: BrandConfig = brandSchema.parse({
  name: 'Nexş',
  contact: {
    whatsapp: '+905376644272',
    email: 'dev@nexs.studio',
  },
});
