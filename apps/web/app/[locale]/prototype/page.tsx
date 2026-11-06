import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { LoopVideo, type LoopName } from '@/components/brand/LoopVideo';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';

type Props = { params: Promise<{ locale: string }> };

export const metadata: Metadata = { title: 'Prototype', robots: { index: false, follow: false } };

const CLIPS: readonly { name: LoopName; title: string; where: string; href: string; how: string }[] = [
  { name: 'studio-loop', title: 'Studio loop', where: 'Top of the custom studio', href: '/studio', how: 'Plays as soon as the page opens.' },
  { name: 'story-loop', title: 'Our story', where: 'Top of the About page', href: '/about', how: 'Plays as soon as the page opens.' },
  { name: 'delivery-loop', title: 'Delivery', where: 'Top of the Delivery page', href: '/delivery', how: 'Plays as soon as the page opens.' },
  { name: 'not-found', title: 'Page not found', where: 'Any address that does not exist', href: '/this-page-does-not-exist', how: 'Opens a page that does not exist on purpose.' },
  { name: 'order-placed', title: 'Order placed', where: 'Order and custom request confirmation', href: '/shop', how: 'Add a piece to the bag and check out. It plays on the confirmation page.' },
  { name: 'design-wait', title: 'Designer waiting', where: 'AI pattern designer, while a design is generated', href: '/studio', how: 'Only shows during a live AI request, so check it here until the Claude API is on.' },
];

/** A team page for the prototype: every video in one place, with the way to reach it on the site. English only; remove before launch. */
export default async function PrototypePage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  return (
    <div className="wrap grid gap-[clamp(24px,4vw,40px)] py-[clamp(32px,5vw,64px)]" dir="ltr" lang="en" data-testid="prototype">
      <div className="grid gap-3">
        <h1 className="text-[clamp(2.2rem,5vw,3.8rem)] leading-none">Prototype videos</h1>
        <p className="max-w-[60ch] text-[1.05rem] text-muted">Every paper video on the site, playing here, with how to find each one in its real place. This page is for the team and is hidden from search engines.</p>
      </div>
      <ul className="grid grid-cols-3 gap-x-5 gap-y-8 max-[1080px]:grid-cols-2 max-[640px]:grid-cols-1">
        {CLIPS.map((clip) => (
          <li key={clip.name} className="grid content-start gap-2.5">
            <LoopVideo name={clip.name} className="aspect-video w-full rounded-[18px] object-cover" />
            <h2 className="text-[1.3rem]">{clip.title}</h2>
            <p className="text-muted">
              {clip.where}. {clip.how}
            </p>
            <Link href={clip.href} className="justify-self-start font-semibold underline underline-offset-4">
              Go to it
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
