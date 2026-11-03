'use client';

import { useRef, useState, type Ref } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { controlClass } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import { copyToClipboard } from '@/lib/studio/clipboard';

type Props = { prompt: string; copyButton: Ref<HTMLButtonElement> };

/** Step 2: the prompt to take to an AI chat. If the browser refuses the clipboard, the text is selected for Ctrl+C. */
export function CopyStep({ prompt, copyButton }: Props) {
  const t = useTranslations('aiPattern.external');
  const box = useRef<HTMLTextAreaElement>(null);
  const [outcome, setOutcome] = useState<'copied' | 'manual' | null>(null);

  const copy = () => {
    // Called straight from the click, as browsers require; the result only picks the message.
    void copyToClipboard(prompt).then((ok) => {
      if (!ok) {
        box.current?.focus();
        box.current?.select();
      }
      setOutcome(ok ? 'copied' : 'manual');
    });
  };

  return (
    <>
      <p className="text-[.9rem] text-muted" data-testid="ai-ext-copy-help">
        {t('copyHelp')}
      </p>
      <div className="grid justify-items-start gap-2">
        <Button ref={copyButton} onClick={copy} data-testid="ai-ext-copy" className="px-5 py-2.5">
          {t('copyPrompt')}
        </Button>
        <p role="status" className="text-[.85rem] font-medium" data-testid="ai-ext-copy-status">
          {outcome === 'copied' ? t('copied') : outcome === 'manual' ? t('copyManual') : ''}
        </p>
      </div>
      <label className="grid gap-1.5">
        <span className="text-[.9rem] font-semibold">{t('promptBoxLabel')}</span>
        {/* The prompt is written in English for the AI, so it stays left to right whatever the page's language. */}
        <textarea
          ref={box}
          readOnly
          dir="ltr"
          lang="en"
          rows={7}
          value={prompt}
          data-testid="ai-ext-prompt"
          className={cn(controlClass, 'resize-y text-start font-mono text-[.8rem] leading-snug')}
        />
      </label>
    </>
  );
}
