import { useTranslations } from 'next-intl';
import { Knot } from '@/components/brand/Knot';
import { ButtonLink } from '@/components/ui/Button';

/** Shown when there is nothing to check out. */
export function EmptyBag() {
  const t = useTranslations('checkout.empty');
  return (
    <div className="grid justify-items-center gap-3.5 py-[clamp(40px,8vw,96px)] text-center text-muted" data-testid="empty-bag">
      <Knot className="size-16 text-line" />
      <h2 className="text-2xl text-fg">{t('title')}</h2>
      <p className="max-w-[44ch]">{t('body')}</p>
      <ButtonLink variant="primary" href="/shop">
        {t('cta')}
      </ButtonLink>
    </div>
  );
}
