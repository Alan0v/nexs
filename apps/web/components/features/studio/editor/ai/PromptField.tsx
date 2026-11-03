'use client';

import type { Ref } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { LocaleCode } from '@nexs/config';
import { PATTERN_PROMPT_MAX } from '@nexs/core';
import { Field, controlClass } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import { formatCount } from '@/lib/format';

type Props = {
  id: string;
  value: string;
  error: string | null;
  ref?: Ref<HTMLTextAreaElement>;
  onChange: (value: string) => void;
};

/** The description box: labelled, with a character counter, and the error tied to it for screen readers. */
export function PromptField({ id, value, error, ref, onChange }: Props) {
  const t = useTranslations('aiPattern');
  const locale = useLocale() as LocaleCode;

  return (
    <Field
      id={id}
      label={t('promptLabel')}
      error={error ?? undefined}
      hint={
        <span className="flex flex-wrap justify-between gap-x-3">
          <span>{t('promptHint')}</span>
          <span className="tabular-nums" data-testid="ai-counter">
            {t('counter', { count: formatCount(value.length, locale), max: formatCount(PATTERN_PROMPT_MAX, locale) })}
          </span>
        </span>
      }
    >
      {(control) => (
        <textarea
          {...control}
          ref={ref}
          rows={3}
          maxLength={PATTERN_PROMPT_MAX}
          value={value}
          placeholder={t('promptPlaceholder')}
          data-testid="ai-prompt"
          onChange={(event) => onChange(event.target.value)}
          className={cn(controlClass, 'min-h-24 resize-y')}
        />
      )}
    </Field>
  );
}
