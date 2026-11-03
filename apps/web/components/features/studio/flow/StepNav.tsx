'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';
import { ArrowIcon } from '@/components/ui/icons';

type Props = {
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  nextDisabled?: boolean;
};

/** Back and Continue under a step. Either side is left out when it has nothing to do. */
export function StepNav({ onBack, onNext, nextLabel, nextDisabled }: Props) {
  const t = useTranslations('studioFlow');
  return (
    <div className="mt-[clamp(24px,4vw,40px)] flex flex-wrap items-center justify-between gap-3">
      {onBack ? (
        <Button variant="stitch" onClick={onBack} data-testid="step-back">
          <ArrowIcon className="size-[18px] rotate-180" />
          {t('back')}
        </Button>
      ) : (
        <span />
      )}
      {onNext && (
        <Button variant="primary" onClick={onNext} disabled={nextDisabled} data-testid="step-next">
          {nextLabel ?? t('next')}
          <ArrowIcon className="size-[18px]" />
        </Button>
      )}
    </div>
  );
}
