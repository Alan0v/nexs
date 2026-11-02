import { localize, Money, type Order } from '../domain';
import type { PaymentInstruction, PaymentProvider } from '../ports';

/** Pay the courier on delivery. Nothing to do online. */
export class CashOnDeliveryProvider implements PaymentProvider {
  readonly id = 'cash_on_delivery' as const;

  async begin(): Promise<PaymentInstruction> {
    return { kind: 'pay_on_delivery' };
  }
}

/**
 * Hands the order to WhatsApp, where the shop confirms it and arranges payment.
 * The message carries the order number and items only; the shopper's number arrives with the chat.
 */
export class WhatsAppProvider implements PaymentProvider {
  readonly id = 'whatsapp' as const;

  constructor(private readonly shopNumberE164: string) {}

  async begin(order: Order): Promise<PaymentInstruction> {
    const { locale, lines } = order.data;
    const items = lines.map(
      (l) => `${l.quantity} × ${localize(l.name, 'en')} (${l.size}) ${Money.fromData(l.unitPrice).multiply(l.quantity).format(locale)}`,
    );
    const text = [`Nexş order ${order.number}`, ...items, `Total: ${order.total.format(locale)}`].join('\n');
    const digits = this.shopNumberE164.replace(/\D/g, '');
    return { kind: 'whatsapp', url: `https://wa.me/${digits}?text=${encodeURIComponent(text)}` };
  }
}
