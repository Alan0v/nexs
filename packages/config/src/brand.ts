import { z } from 'zod';

declare const process: { env?: Record<string, string | undefined> } | undefined;

export const brandSchema = z.object({
  name: z.string().min(1),
  url: z.string().url(),
  location: z.string().min(1),
  contact: z.object({
    /** E.164, used for wa.me links and WhatsApp payment. */
    whatsapp: z.string().regex(/^\+\d{8,15}$/),
    email: z.string().email(),
  }),
});
export type BrandConfig = z.infer<typeof brandSchema>;

const siteUrl = (typeof process !== 'undefined' ? process.env?.NEXT_PUBLIC_SITE_URL?.trim() : undefined) || 'https://nexs.studio';

export const brand: BrandConfig = brandSchema.parse({
  name: 'Nexş',
  url: siteUrl,
  location: 'Batman, Türkiye',
  contact: {
    whatsapp: '+905376644272',
    email: 'dev@nexs.studio',
  },
});
