import { getTranslations } from 'next-intl/server';
import { Diorama } from '@/components/brand/Diorama';
import { ArrowIcon } from '@/components/ui/icons';
import { ButtonLink } from '@/components/ui/Button';
import { Magnetic } from '@/components/ui/Magnetic';
import { HeroCopy } from './HeroCopy';
import { HeroHotspot } from './HeroHotspot';

/** Home hero: the pitch and two calls to action, beside the paper diorama with its shoppable hotspot. */
export async function Hero() {
  const [t, usp, footer] = await Promise.all([getTranslations('hero'), getTranslations('usp'), getTranslations('footer')]);
  const words = t('title').split(/\s+/);

  return (
    <section>
      <div className="wrap grid grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] items-center gap-[clamp(24px,5vw,72px)] pt-[clamp(28px,5vw,64px)] pb-[clamp(40px,6vw,80px)] max-[900px]:grid-cols-1">
        <HeroCopy>
          <p className="label-mono inline-flex items-center gap-2.5 text-muted before:size-2 before:rounded-full before:bg-accent before:content-['']">
            {t('eyebrow')}
          </p>
          <h1 className="text-[clamp(2.8rem,6.2vw,5.8rem)] leading-[.96]">
            {words.map((word, i) => (
              <span key={`${word}-${i}`}>
                {i > 0 ? ' ' : null}
                <span data-word className="inline-block">
                  {word}
                </span>
              </span>
            ))}
          </h1>
          <p className="max-w-[46ch] text-[1.15rem] text-muted">{t('body')}</p>
          <div className="flex flex-wrap gap-3">
            <Magnetic>
              <ButtonLink variant="primary" href="/#shop">
                <span>{t('ctaShop')}</span>
                <ArrowIcon className="size-[18px]" />
              </ButtonLink>
            </Magnetic>
            <ButtonLink variant="stitch" href="/#studio">
              {t('ctaDesign')}
            </ButtonLink>
          </div>
          <ul className="mt-1.5 flex flex-wrap gap-x-[22px] gap-y-2 p-0 text-[.9rem] text-muted">
            {[usp('handmade'), usp('measured'), footer('payCod')].map((tick) => (
              <li key={tick} className="inline-flex items-center gap-2 before:font-mono before:font-semibold before:text-accent before:content-['×']">
                {tick}
              </li>
            ))}
          </ul>
        </HeroCopy>
        <Diorama>
          <HeroHotspot />
          <span className="label-mono absolute start-[18px] bottom-[18px] rounded-full border border-snow/22 bg-coal/70 px-3 py-[7px] text-snow backdrop-blur-[6px]">
            {t('chip')}
          </span>
        </Diorama>
      </div>
    </section>
  );
}
