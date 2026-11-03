import { getTranslations } from 'next-intl/server';
import { ButtonLink } from '@/components/ui/Button';

/** Unknown addresses inside a locale (and missing orders or requests), with the site around them. */
export default async function LocaleNotFound() {
  const t = await getTranslations('notFound');
  return (
    <div className="wrap grid min-h-[60dvh] content-center justify-items-start gap-5 py-[clamp(48px,8vw,112px)]" data-testid="not-found">
      <p className="label-mono text-muted">{t('eyebrow')}</p>
      {/* A dropped stitch: one gap in an otherwise even row. */}
      <div aria-hidden className="flex gap-1.5">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} className={i === 5 ? 'size-4 rounded-full border-[1.5px] border-dashed border-accent' : 'size-4 rounded-full bg-coal'} />
        ))}
      </div>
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
  );
}
