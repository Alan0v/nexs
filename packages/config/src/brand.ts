import { z } from 'zod';

export const brandSchema = z.object({
  name: z.string().min(1),
  contact: z.object({
    whatsapp: z.string().min(1),
    email: z.string().email(),
  }),
  socials: z.object({
    instagram: z.string().url(),
    tiktok: z.string().url(),
  }),
});
export type BrandConfig = z.infer<typeof brandSchema>;

// TODO: every contact/social value below is a PLACEHOLDER until the owner supplies real ones.
export const brand: BrandConfig = brandSchema.parse({
  name: 'Nexş',
  contact: {
    whatsapp: '+9640000000000', // TODO: real WhatsApp number (E.164)
    email: 'hello@example.com', // TODO: real contact email
  },
  socials: {
    instagram: 'https://instagram.com/nexs.placeholder', // TODO
    tiktok: 'https://tiktok.com/@nexs.placeholder', // TODO
  },
});
