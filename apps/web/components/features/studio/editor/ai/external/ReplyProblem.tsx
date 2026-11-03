'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { MAX_MOTIF } from '@nexs/stitch';
import { patternFixMessage, type ReplyProblem as ProblemCode } from '@nexs/core';
import { Button } from '@/components/ui/Button';
import { controlClass } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import { copyToClipboard } from '@/lib/studio/clipboard';

/** What went wrong with a pasted reply. `blank` is ours (nothing pasted); the rest come from `readPatternReply`. */
export type ReplyFailure = { code: ProblemCode; detail: string } | { code: 'blank'; detail: null };

type Props = { id: string; failure: ReplyFailure | null };

/**
 * A plain-language reason in the shopper's language, announced politely, and (for a real reply) a
 * button that copies the English correction to send back to the AI.
 */
export function ReplyProblem({ id, failure }: Props) {
  const t = useTranslations('aiPattern.external');
  const box = useRef<HTMLTextAreaElement>(null);
  // Remembered with the failure it was for, so a new failure starts without a stale 'copied'.
  const [copy, setCopy] = useState<{ failure: ReplyFailure; ok: boolean } | null>(null);
  const outcome = copy && copy.failure === failure ? (copy.ok ? 'copied' : 'manual') : null;

  useEffect(() => {
    if (outcome === 'manual') {
      box.current?.focus();
      box.current?.select();
    }
  }, [outcome]);

  const correction = failure?.detail ? patternFixMessage(failure.detail) : null;
  const copyCorrection = () => {
    if (correction && failure) void copyToClipboard(correction).then((ok) => setCopy({ failure, ok }));
  };

  return (
    <div className="grid gap-2" data-testid="ai-ext-problem">
      {/* The region stays in the page so that text added to it is announced. */}
      <div role="status" aria-live="polite" id={id}>
        {failure && (
          <p className="flex items-start gap-2 text-[.9rem] font-medium" data-testid="ai-ext-error">
            <span aria-hidden="true" className="mt-[.45em] size-2 flex-none rounded-full bg-rose" />
            <span>{failure.code === 'blank' ? t('replyEmpty') : `${t('problemTitle')} ${t(`problems.${failure.code}`, { max: MAX_MOTIF })}`}</span>
          </p>
        )}
      </div>
      {correction && (
        <>
          <p className="text-[.85rem] text-muted">{t('problemNext')}</p>
          <div className="grid justify-items-start gap-2">
            <Button variant="stitch" onClick={copyCorrection} data-testid="ai-ext-copy-fix" className="px-5 py-2.5">
              {t('copyFix')}
            </Button>
            <p role="status" className="text-[.85rem] font-medium" data-testid="ai-ext-fix-status">
              {outcome === 'copied' ? t('fixCopied') : outcome === 'manual' ? t('copyManual') : ''}
            </p>
          </div>
          {outcome === 'manual' && (
            <label className="grid gap-1.5">
              <span className="text-[.9rem] font-semibold">{t('fixLabel')}</span>
              <textarea ref={box} readOnly dir="ltr" lang="en" rows={4} value={correction} className={cn(controlClass, 'resize-y text-start text-[.85rem]')} />
            </label>
          )}
        </>
      )}
    </div>
  );
}
