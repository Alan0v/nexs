import { getLocale, getTranslations } from 'next-intl/server';
import { localize } from '@nexs/core';
import { Link } from '@/i18n/navigation';
import { catalog } from '@/lib/server/shop';
import { FooterWordmark } from './FooterWordmark';
import { NewsletterForm } from './NewsletterForm';

const columnTitle = 'mb-1 text-[.85rem] font-medium text-snow/55';
const columnLink = 'no-underline hover:text-gold-2 max-[640px]:py-[9px]';
const HELP = [
  ['/about', 'about'],
  ['/size-guide', 'sizing'],
  ['/care', 'care'],
  ['/delivery', 'shipping'],
  ['/faq', 'faq'],
  ['/contact', 'contact'],
] as const;

export async function Footer() {
  const locale = await getLocale();
  const [t, listing, categories] = await Promise.all([
    getTranslations('footer'),
    getTranslations('listing'),
    catalog.categories(),
  ]);

  return (
    <footer className="overflow-hidden bg-coal text-snow">
      <div className="wrap grid grid-cols-[minmax(0,1.2fr)_repeat(3,minmax(0,.6fr))] gap-8 pt-[72px] pb-10 max-[1080px]:grid-cols-2 max-[640px]:grid-cols-1">
        <div>
          <h2 className="text-[clamp(2rem,3.8vw,3rem)] leading-none">{t('title')}</h2>
          <p className="mt-2.5 text-snow/65">{t('body')}</p>
          <NewsletterForm />
        </div>
        <nav aria-label={t('shop')} className="grid content-start gap-2.5">
          <b className={columnTitle}>{t('shop')}</b>
          <Link href="/shop" className={columnLink}>
            {listing('all')}
          </Link>
          {categories.map((category) => (
            <Link key={category.id} href={{ pathname: '/shop', query: { category: category.slug } }} className={columnLink}>
              {localize(category.name, locale)}
            </Link>
          ))}
        </nav>
        <nav aria-label={t('help')} className="grid content-start gap-2.5">
          <b className={columnTitle}>{t('help')}</b>
          {HELP.map(([href, key]) => (
            <Link key={key} href={href} className={columnLink}>
              {t(key)}
            </Link>
          ))}
        </nav>
        <div className="grid content-start gap-2.5">
          <b className={columnTitle}>{t('pay')}</b>
          <div className="flex flex-wrap gap-2">
            {(['payCod', 'payCard', 'payWhatsapp'] as const).map((key) => (
              <span key={key} className="rounded-full border border-snow/22 px-3 py-[5px] text-[.82rem]">
                {t(key)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="wrap flex flex-wrap justify-between gap-2.5 border-t border-dashed border-snow/18 py-[18px] text-[.85rem] text-snow/55">
        <span>{t('legal')}</span>
        <nav aria-label={t('legalNav')} className="flex gap-4">
          <Link href="/privacy" className={columnLink}>
            {t('privacy')}
          </Link>
          <Link href="/terms" className={columnLink}>
            {t('terms')}
          </Link>
          <Link href="/prototype" className={columnLink} data-testid="prototype-link">
            {t('prototype')}
          </Link>
        </nav>
        <span>{t('draft')}</span>
      </div>
      <FooterWordmark />
    </footer>
  );
}
