import { getTranslations } from 'next-intl/server';
import type { LocaleCode } from '@nexs/config';
import { DomainError, type Order } from '@nexs/core';
import { buttonClass } from '@/components/ui/Button';
import { payments } from '@/lib/server/shop';

/** The chat link, rebuilt from the order so it never has to be stored or passed around. */
async function whatsappUrl(order: Order): Promise<string | null> {
  try {
    const instruction = await payments.get('whatsapp', order.data.regionId).begin(order);
    return instruction.kind === 'whatsapp' ? instruction.url : null;
  } catch (error) {
    // The region stopped offering WhatsApp since the order was placed: show no button rather than fail.
    if (error instanceof DomainError) return null;
    throw error;
  }
}

/** What the shopper does next to pay, which depends on the method they chose. */
export async function OrderPayment({ order, locale }: { order: Order; locale: LocaleCode }) {
  const t = await getTranslations({ locale, namespace: 'order.payment' });
  const { paymentMethod } = order.data;

  if (paymentMethod === 'cash_on_delivery') {
    return (
      <p>
        {t.rich('cash', { total: order.total.format(locale), money: (chunks) => <bdi dir="ltr">{chunks}</bdi> })}
      </p>
    );
  }

  if (paymentMethod === 'whatsapp') {
    const url = await whatsappUrl(order);
    return (
      <div className="grid justify-items-start gap-3">
        <p>{t('whatsapp')}</p>
        {url && (
          <a href={url} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: 'primary' })}>
            {t('openWhatsapp')}
          </a>
        )}
      </div>
    );
  }

  return null;
}
