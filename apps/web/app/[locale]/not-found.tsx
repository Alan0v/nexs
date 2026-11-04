import { getTranslations } from 'next-intl/server';
import { PaperCard } from '@/components/brand/PaperCard';
import { Spot } from '@/components/brand/Spot';
import { ButtonLink } from '@/components/ui/Button';

/** Unknown addresses inside a locale (and missing orders or requests), with the site around them. */
export default async function LocaleNotFound() {
  const t = await getTranslations('notFound');
  return (
    <div
      className="wrap grid min-h-[60dvh] grid-cols-[minmax(0,1fr)_minmax(0,380px)] items-center gap-[clamp(24px,5vw,56px)] py-[clamp(48px,8vw,112px)] max-[760px]:grid-cols-1"
      data-testid="not-found"
    >
      <div className="grid justify-items-start gap-5 max-[760px]:order-2">
        <p className="label-mono text-muted">{t('eyebrow')}</p>
        <h1 className="max-w-[18ch] text-[clamp(2.2rem,5.5vw,4.2rem)] leading-none">{t('title')}</h1>
        <p className="max-w-[52ch] text-[1.05rem] leading-relaxed text-muted">{t('body')}</p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/">{t('home')}</ButtonLink>
          <ButtonLink href="/shop" variant="stitch">
            {t('shop')}
          </ButtonLink>
          <ButtonLink href="/studio" variant="stitch">
            {t('studio')}
          </ButtonLink>
        </div>
      </div>
      <PaperCard tone="gold" className="aspect-[4/3] w-full max-w-[380px] max-[760px]:order-1 max-[760px]:max-w-[240px]">
        <Spot name="state-404" live className="w-[58%]" />
      </PaperCard>
    </div>
  );
}
