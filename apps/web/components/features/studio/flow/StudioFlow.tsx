'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { DesignStep } from '@/components/features/studio/editor/DesignStep';
import { MeasurementsStep } from '@/components/features/studio/measurements/MeasurementsStep';
import { PhotosStep } from '@/components/features/studio/references/PhotosStep';
import { SendStep } from '@/components/features/studio/review/SendStep';
import { useShop } from '@/components/features/shop/ShopProvider';
import { Button } from '@/components/ui/Button';
import { useShopText } from '@/lib/shop/use-shop-text';
import { useStudioStore } from '@/lib/stores/studio-store';
import type { PatternMode } from '@/lib/studio/pattern-mode';
import { isStepId } from '@/lib/studio/steps';
import { baseYarnOf, templateForProduct } from '@/lib/studio/templates';
import { ConfirmDialog } from './ConfirmDialog';
import { StartStep } from './StartStep';
import { StepHeader } from './StepHeader';
import { useDraftAutosave } from './use-draft-autosave';

type Props = {
  /** Slug of the shop piece to start from (`?from=`). */
  from?: string;
  /** Step to open on (`?step=`); steps that are not reachable yet fall back to the furthest one. */
  step?: string;
  /** How the AI pattern designer is offered (decided on the server, not in the browser). */
  patternMode: PatternMode;
};

/** The studio: reads the saved draft (or the link's starting piece), then shows the current step. */
export function StudioFlow({ from, step: requestedStep, patternMode }: Props) {
  const t = useTranslations('studioFlow');
  const shop = useShop();
  const { text } = useShopText();
  // The catalogue is read when the draft is opened, not each time the region changes it.
  const shopRef = useRef(shop);
  useEffect(() => {
    shopRef.current = shop;
  });

  const ready = useStudioStore((s) => s.ready);
  const step = useStudioStore((s) => s.step);
  const templateId = useStudioStore((s) => s.templateId);
  const productId = useStudioStore((s) => s.productId);
  const hydrate = useStudioStore((s) => s.hydrate);
  const reset = useStudioStore((s) => s.reset);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef<string | null>(null);

  useEffect(() => {
    const product = from ? shopRef.current.products.find((p) => p.slug === from) : undefined;
    hydrate({
      start: product ? { templateId: templateForProduct(product), productId: product.id, baseYarn: baseYarnOf(product) } : null,
      step: isStepId(requestedStep) ? requestedStep : null,
    });
    return () => useStudioStore.setState({ ready: false });
  }, [from, requestedStep, hydrate]);

  useDraftAutosave(ready);

  // Moving between steps moves the reader to the new step's title, as a page change would.
  useEffect(() => {
    if (!ready) return;
    if (shownStep.current !== null && shownStep.current !== step) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: 'start' });
    }
    shownStep.current = step;
  }, [ready, step]);

  const product = productId ? shop.productById.get(productId) : undefined;

  return (
    <div className="wrap pt-[clamp(24px,4vw,48px)] pb-[clamp(48px,7vw,96px)]" data-testid="studio" data-step={ready ? step : 'loading'}>
      <header className="mb-[clamp(20px,3vw,32px)] flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="grid gap-2">
          <p className="label-mono text-muted">{t('eyebrow')}</p>
          <h1 ref={heading} tabIndex={-1} className="text-[clamp(2rem,4vw,3.2rem)] leading-none outline-offset-8">
            {ready ? t(`titles.${step}`) : t('eyebrow')}
          </h1>
          <p className="max-w-[60ch] text-muted">{ready ? t(`intros.${step}`) : t('loading')}</p>
          {ready && product && <p className="text-[.9rem] font-semibold">{t('basedOn', { name: text(product.data.name) })}</p>}
        </div>
        {ready && templateId && (
          <Button variant="stitch" onClick={() => setConfirmOpen(true)} data-testid="start-over">
            {t('startOver')}
          </Button>
        )}
      </header>

      {!ready ? (
        <p role="status" className="py-10 text-muted">
          {t('loading')}
        </p>
      ) : (
        <>
          <StepHeader />
          {step === 'start' && <StartStep />}
          {step === 'measurements' && <MeasurementsStep />}
          {step === 'design' && <DesignStep patternMode={patternMode} />}
          {step === 'photos' && <PhotosStep />}
          {step === 'send' && <SendStep />}
        </>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={t('startOverTitle')}
        body={t('startOverBody')}
        confirmLabel={t('startOverConfirm')}
        cancelLabel={t('keepWorking')}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          reset();
          setConfirmOpen(false);
        }}
      />
    </div>
  );
}
