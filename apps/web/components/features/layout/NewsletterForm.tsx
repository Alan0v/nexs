'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';

/** Concept-stage sign-up: it only says nothing was sent. */
export function NewsletterForm() {
  const t = useTranslations('footer');
  const [sent, setSent] = useState(false);

  return (
    <>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setSent(true);
        }}
        className="mt-[22px] flex max-w-[460px] gap-2 rounded-full bg-snow/8 p-1.5"
      >
        <label htmlFor="newsletter-email" className="sr-only">
          {t('email')}
        </label>
        <input
          id="newsletter-email"
          type="email"
          autoComplete="email"
          placeholder={t('email')}
          className="min-w-0 flex-1 border-0 bg-transparent px-3.5 py-2.5 text-snow outline-none placeholder:text-snow/50"
        />
        <Button type="submit" variant="light" className="px-5 py-[11px]">
          {t('cta')}
        </Button>
      </form>
      <p role="status" className="mt-2 min-h-[1.3em] text-[.85rem] text-snow/65">
        {sent ? t('concept') : ''}
      </p>
    </>
  );
}
