import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { LoopVideo } from '@/components/brand/LoopVideo';
import { ButtonLink } from '@/components/ui/Button';

export async function generateMetadata(): Promise<Metadata> {
  try {
    const t = await getTranslations('notFound');
    return { title: t('eyebrow'), robots: { index: false, follow: false } };
  } catch {
    return { title: '404', robots: { index: false, follow: false } };
  }
}

/** Unknown addresses inside a locale (and missing orders or requests), with the site around them. */
export default async function LocaleNotFound() {
  const t = await getTranslations('notFound');
  return (
    <div
      className="wrap grid min-h-[60dvh] grid-cols-[minmax(0,1fr)_minmax(0,480px)] items-center gap-[clamp(24px,5vw,56px)] py-[clamp(48px,8vw,112px)] max-[760px]:grid-cols-1"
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
      <LoopVideo name="not-found" className="aspect-video w-full rounded-[20px] object-cover max-[760px]:order-1" />
    </div>
  );
}
