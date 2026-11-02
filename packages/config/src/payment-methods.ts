import { z } from 'zod';
import { regionIdSchema, type RegionId } from './regions';

export const paymentMethodIdSchema = z.enum(['cash_on_delivery', 'card', 'whatsapp']);
export type PaymentMethodId = z.infer<typeof paymentMethodIdSchema>;

export const paymentMethodSchema = z.object({
  id: paymentMethodIdSchema,
  enabled: z.boolean(),
  regions: z.array(regionIdSchema).min(1),
});
export type PaymentMethodConfig = z.infer<typeof paymentMethodSchema>;

// PLACEHOLDER: which methods are live per region is a business decision.
// `card` stays disabled until a provider is chosen (iyzico for TR; FIB/FastPay/ZainCash for IQ).
export const paymentMethods: readonly PaymentMethodConfig[] = z.array(paymentMethodSchema).parse([
  { id: 'cash_on_delivery', enabled: true, regions: ['iraq-krg', 'turkey'] },
  { id: 'card', enabled: false, regions: ['iraq-krg', 'turkey', 'international'] },
  { id: 'whatsapp', enabled: true, regions: ['iraq-krg', 'turkey', 'international'] },
]);

export function getPaymentMethodsForRegion(region: RegionId): PaymentMethodConfig[] {
  return paymentMethods.filter((m) => m.enabled && m.regions.includes(region));
}
