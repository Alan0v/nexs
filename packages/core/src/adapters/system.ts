import { getRegion, type RegionId } from '@nexs/config';
import { Money, type Order } from '../domain';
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

/** Logs new orders. Swap for email/WhatsApp/Slack notifications to the shop. */
export class LogNotifier implements Notifier {
  async orderPlaced(order: Order) {
    console.info(`[nexs] order placed ${order.number} ${order.total.format('en')}`);
  }
}
