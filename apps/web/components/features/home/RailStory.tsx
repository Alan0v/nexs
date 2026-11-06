import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { ArrowIcon } from '@/components/ui/icons';
import { ButtonLink } from '@/components/ui/Button';

/**
 * The brand's story on the empty side of a wide photo. A phone stacks the words above the tall
 * photo, which fades in at its top so the two read as one surface.
 */
export async function RailStory() {
  const [t, nav] = await Promise.all([getTranslations('home'), getTranslations('nav')]);
  return (
    <section className="wrap pb-[clamp(48px,7vw,96px)]">
      <div className="relative grid overflow-hidden rounded-[28px] bg-[#e9e1d5] text-coal min-[761px]:aspect-[1376/768] min-[761px]:items-center">
        <Image src="/photos/brand/rail-wide.webp" alt="" fill unoptimized sizes="100vw" className="object-cover select-none rtl:-scale-x-100 max-[760px]:hidden" />
        <div className="relative grid max-w-[min(44%,460px)] justify-items-start gap-4 p-[clamp(24px,5vw,64px)] max-[760px]:max-w-none max-[760px]:pb-0">
          <h2 className="text-[clamp(2rem,4vw,3.4rem)] leading-[1.02]">{t('storyTitle')}</h2>
          <p className="text-[1.05rem] text-coal/75">{t('storyBody')}</p>
          <ButtonLink href="/about">
            {nav('story')}
            <ArrowIcon className="size-[18px]" />
          </ButtonLink>
        </div>
        <span className="relative block aspect-[768/860] [mask-image:linear-gradient(transparent,#000_16%)] min-[761px]:hidden">
          <Image src="/photos/brand/rail-tall.webp" alt="" fill unoptimized sizes="100vw" className="object-cover object-bottom select-none" />
        </span>
      </div>
    </section>
  );
}
