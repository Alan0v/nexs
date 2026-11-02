import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { Knot } from '@/components/brand/Knot';

function UspIcon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="-12 -12 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" className="size-[34px] flex-none text-accent">
      {children}
    </svg>
  );
}

/** Four promises in a row under the page content. */
export async function UspStrip() {
  const t = await getTranslations('usp');
  const item = 'flex items-center gap-3 text-[.95rem] font-semibold';
  return (
    <section className="border-y border-dashed border-line">
      <div className="wrap grid grid-cols-4 gap-4 py-[26px] max-[1080px]:grid-cols-2 max-[640px]:grid-cols-1">
        <div className={item}>
          <UspIcon>
            <path d="M-6-6 6 6M6-6-6 6" />
          </UspIcon>
          <span>{t('handmade')}</span>
        </div>
        <div className={item}>
          <UspIcon>
            <path d="M-9 4h18M-9 4v-3M-4.5 4v-2M0 4v-3M4.5 4v-2M9 4v-3" />
          </UspIcon>
          <span>{t('measured')}</span>
        </div>
        <div className={item}>
          <UspIcon>
            <ellipse rx="8" ry="4.5" />
            <ellipse rx="3" ry="1.6" />
          </UspIcon>
          <span>{t('payment')}</span>
        </div>
        <div className={item}>
          <Knot className="size-[30px] flex-none text-accent" />
          <span>{t('delivery')}</span>
        </div>
      </div>
    </section>
  );
}
