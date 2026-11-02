'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Knot } from '@/components/brand/Knot';
import { motionAllowed } from '@/lib/motion/use-motion';

const KEYS = ['one', 'two', 'three'] as const;

/** Rotating shop notices. Static (first notice only) when the shopper prefers reduced motion. */
export function AnnouncementBar() {
  const t = useTranslations('announce');
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!motionAllowed()) return;
    let swap: number | undefined;
    const timer = window.setInterval(() => {
      setLeaving(true);
      swap = window.setTimeout(() => {
        setIndex((i) => (i + 1) % KEYS.length);
        setLeaving(false);
      }, 350);
    }, 4200);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(swap);
    };
  }, []);

  return (
    <div role="region" aria-label={t('label')} className="bg-coal text-[.82rem] text-snow">
      <div className="wrap flex h-[38px] items-center justify-center gap-2.5 overflow-hidden">
        <Knot className="size-3.5 text-rose-2" />
        <span
          className={`inline-block transition-[opacity,translate] duration-[350ms] ease-expo ${leaving ? '-translate-y-2 opacity-0' : ''}`}
        >
          {t(KEYS[index]!)}
        </span>
      </div>
    </div>
  );
}
