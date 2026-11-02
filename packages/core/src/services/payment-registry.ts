import { getPaymentMethodsForRegion, type PaymentMethodId, type RegionId } from '@nexs/config';
import { DomainError } from '../domain';
import type { PaymentProvider } from '../ports';

/** Which payment methods a region offers: enabled in config AND backed by a provider. */
export class PaymentRegistry {
  private readonly providers: ReadonlyMap<PaymentMethodId, PaymentProvider>;

  constructor(
    providers: readonly PaymentProvider[],
    private readonly methodsFor: (region: RegionId) => { id: PaymentMethodId }[] = getPaymentMethodsForRegion,
  ) {
    this.providers = new Map(providers.map((p) => [p.id, p]));
  }

  availableFor(region: RegionId): PaymentMethodId[] {
    return this.methodsFor(region)
      .map((m) => m.id)
      .filter((id) => this.providers.has(id));
  }

  get(method: PaymentMethodId, region: RegionId): PaymentProvider {
    const provider = this.providers.get(method);
    if (!provider || !this.availableFor(region).includes(method)) {
      throw new DomainError('payment_unavailable', `${method} is not available in ${region}`);
    }
    return provider;
  }
}
