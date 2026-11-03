'use client';

import type { Ref } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { ExampleChips } from '../ExampleChips';
import { PromptField } from '../PromptField';
import { YarnChoice } from '../YarnChoice';

const PROMPT_ID = 'ai-prompt';

type Props = {
  description: string;
  yarnIds: readonly string[];
  error: string | null;
  promptBox: Ref<HTMLTextAreaElement>;
  onDescription: (text: string) => void;
  onYarns: (ids: string[]) => void;
  onCreate: () => void;
};

/** Step 1: the same description box, examples and yarn choice as the API designer, ending in "Create prompt". */
export function DescribeStep({ description, yarnIds, error, promptBox, onDescription, onYarns, onCreate }: Props) {
  const t = useTranslations('aiPattern');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onCreate();
      }}
      noValidate
      className="grid gap-4"
    >
      <PromptField id={PROMPT_ID} ref={promptBox} value={description} error={error} onChange={onDescription} />
      <ExampleChips onPick={onDescription} />
      <YarnChoice selected={yarnIds} onChange={onYarns} />
      <Button type="submit" data-testid="ai-ext-create" className="justify-self-start">
        {t('external.createPrompt')}
      </Button>
    </form>
  );
}
