'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { TextMotif } from '@nexs/stitch';
import { readPatternReply } from '@nexs/core';
import { Button } from '@/components/ui/Button';
import { Field, controlClass } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import { MAX_EXTERNAL_REPLY } from '@/lib/studio/ai-external';
import { ReplyProblem, type ReplyFailure } from './ReplyProblem';

const REPLY_ID = 'ai-ext-reply';
const PROBLEM_ID = 'ai-ext-reply-problem';

type Props = {
  reply: string;
  /** Ids of the yarns the shop has, which a reply may use. */
  yarnIds: readonly string[];
  onReply: (text: string) => void;
  onRead: (motif: TextMotif) => void;
  onStartAgain: () => void;
};

/** Step 3: the AI's reply goes here. It is read and checked in the browser; nothing is sent anywhere. */
export function PasteStep({ reply, yarnIds, onReply, onRead, onStartAgain }: Props) {
  const t = useTranslations('aiPattern.external');
  const [failure, setFailure] = useState<ReplyFailure | null>(null);

  const read = () => {
    if (!reply.trim()) {
      setFailure({ code: 'blank', detail: null });
      return;
    }
    const result = readPatternReply(reply, yarnIds);
    if (result.ok) {
      setFailure(null);
      onRead(result.motif);
    } else {
      setFailure({ code: result.problem, detail: result.detail });
    }
  };

  return (
    <>
      <Field id={REPLY_ID} label={t('replyLabel')} hint={t('replyHint')}>
        {(control) => (
          <textarea
            {...control}
            // The reason sits in a live region below; the box points at it instead of repeating it.
            aria-describedby={[control['aria-describedby'], failure ? PROBLEM_ID : undefined].filter(Boolean).join(' ')}
            aria-invalid={failure ? true : undefined}
            rows={6}
            maxLength={MAX_EXTERNAL_REPLY}
            value={reply}
            data-testid="ai-ext-reply"
            onChange={(event) => onReply(event.target.value)}
            className={cn(controlClass, 'min-h-32 resize-y')}
          />
        )}
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button onClick={read} data-testid="ai-ext-read" className="px-5 py-2.5">
          {t('readReply')}
        </Button>
        <Button
          variant="stitch"
          onClick={() => {
            setFailure(null);
            onStartAgain();
          }}
          data-testid="ai-ext-restart"
          className="px-5 py-2.5"
        >
          {t('startAgain')}
        </Button>
      </div>
      <ReplyProblem id={PROBLEM_ID} failure={failure} />
    </>
  );
}
