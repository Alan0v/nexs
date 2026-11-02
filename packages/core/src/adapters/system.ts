import { getRegion, type RegionId } from '@nexs/config';
import { Money, type CustomRequest, type Order } from '../domain';
import type { Clock, IdGenerator, Notifier, ShippingCalculator } from '../ports';

/** One flat rate per region, from config. Replace with a rate table when the shop has one. */
export class FlatRateShipping implements ShippingCalculator {
  quote(region: RegionId): Money {
    const { flatRate, currency } = getRegion(region);
    return Money.fromMajor(flatRate, currency);
  }
}

export class SystemClock implements Clock {
  now() {
    return new Date();
  }
}

export class RandomIds implements IdGenerator {
  next() {
    return crypto.randomUUID();
  }
}

/** Logs new orders and requests (numbers only, never customer details). Swap for email/WhatsApp to the shop. */
export class LogNotifier implements Notifier {
  async orderPlaced(order: Order) {
    console.info(`[nexs] order placed ${order.number} ${order.total.format('en')}`);
  }

  async customRequestSubmitted(request: CustomRequest) {
    console.info(`[nexs] custom request ${request.number} (${request.data.design.templateId})`);
  }
}
