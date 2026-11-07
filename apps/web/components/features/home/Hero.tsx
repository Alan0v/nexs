import { getTranslations } from 'next-intl/server';
import { ArrowIcon } from '@/components/ui/icons';
import { Link } from '@/i18n/navigation';
import { Cover } from './Cover';

/** Home hero: the cover, with the pitch and its two calls to action in the lower corner. */
export async function Hero() {
  const t = await getTranslations('hero');
  // Each clause gets its own line, so the title always breaks at its comma.
  const clauses = t('title').split(/(?<=[,،])\s+/);

  return (
    <Cover>
      <p data-rise className="label-mono font-semibold">
        {t('eyebrow')}
      </p>
      <h1 data-rise className="text-[clamp(1.9rem,2.9vw,3.1rem)] leading-[.98]">
        {clauses.map((clause) => (
          <span key={clause} className="block [text-wrap:balance]">
            {clause}
          </span>
        ))}
      </h1>
      <div data-rise className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link href="/#shop" className="inline-flex items-center gap-2.5 rounded-full bg-[var(--copy-ink)] px-6 py-3.5 text-[.95rem] font-semibold text-[var(--copy-stage)] no-underline transition-colors duration-500">
          {t('ctaShop')}
          <ArrowIcon className="size-[18px]" />
        </Link>
        <Link href="/studio" className="py-2 text-[.95rem] font-semibold text-inherit underline decoration-1 underline-offset-[6px]">
          {t('ctaDesign')}
        </Link>
      </div>
    </Cover>
  );
}
