'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { MeasurementKey, Measurements } from '@nexs/stitch';
import { ConfirmDialog } from '@/components/features/studio/flow/ConfirmDialog';
import { StepNav } from '@/components/features/studio/flow/StepNav';
import { controlClass, Field } from '@/components/ui/Field';
import { useStudioStore } from '@/lib/stores/studio-store';
import {
  checkField,
  checkMeasurements,
  inputsFromMeasurements,
  fieldsFor,
  inputsFromPreset,
  presetMatching,
  rangeOf,
  sameMeasurements,
  type MeasurementProblem,
  type SizeName,
} from '@/lib/studio/measurements';
import { MeasureDiagram } from './MeasureDiagram';
import { SizeChips } from './SizeChips';

type Problems = Partial<Record<MeasurementKey, MeasurementProblem>>;

const fieldId = (key: string) => `measure-${key}`;

/** Size chips and the measurements this garment needs, each with a small "where to measure" drawing. */
export function MeasurementsStep() {
  const t = useTranslations('measure');
  const templateId = useStudioStore((s) => s.templateId)!;
  const inputs = useStudioStore((s) => s.measurements);
  const design = useStudioStore((s) => s.design);
  const setMeasurement = useStudioStore((s) => s.setMeasurement);
  const setMeasurements = useStudioStore((s) => s.setMeasurements);
  const build = useStudioStore((s) => s.build);
  const setStep = useStudioStore((s) => s.setStep);

  const [problems, setProblems] = useState<Problems>({});
  const [rebuild, setRebuild] = useState<Measurements | null>(null);
  const summary = useRef<HTMLDivElement>(null);

  const fields = fieldsFor(templateId);
  const invalid = fields.filter(({ key }) => problems[key]);

  const settle = (key: MeasurementKey, text: string, required: boolean) =>
    setProblems((prev) => {
      const problem = checkField(key, text, required);
      if (!problem) {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return { ...prev, [key]: problem };
    });

  const pickSize = (size: SizeName) => {
    setMeasurements({ ...inputs, ...inputsFromPreset(size) });
    setProblems({});
  };

  const message = (key: MeasurementKey) => {
    const problem = problems[key];
    if (!problem) return undefined;
    const { min, max } = rangeOf(key);
    if (problem === 'required') return t('problems.required', { field: t(`fields.${key}.label`).toLowerCase() });
    if (problem === 'number') return t('problems.number');
    return t('problems.range', { min, max });
  };

  const proceed = () => {
    const { problems: found, value } = checkMeasurements(templateId, inputs);
    if (!value) {
      setProblems(found);
      const first = fields.find(({ key }) => found[key]);
      if (first) document.getElementById(fieldId(first.key))?.focus();
      else summary.current?.focus();
      return;
    }
    setProblems({});
    if (!design) {
      build(value);
      setStep('design');
    } else if (sameMeasurements(design.measurements, value)) {
      setStep('design');
    } else {
      // A new size means a new grid; the shopper's painting cannot carry over, so ask first.
      setRebuild(value);
    }
  };

  return (
    <div className="grid gap-[clamp(24px,4vw,40px)]">
      <SizeChips value={presetMatching(inputs, templateId)} onPick={pickSize} />

      <div ref={summary} tabIndex={-1} aria-live="assertive" className="empty:hidden">
        {invalid.length > 0 && (
          <div className="grid gap-2 rounded-2xl border-[1.5px] border-solid border-rose bg-rose/10 p-4" data-testid="measure-summary">
            <p className="font-semibold">{t('summary')}</p>
            <ul className="grid list-disc gap-1 ps-5">
              {invalid.map(({ key }) => (
                <li key={key}>
                  <a
                    href={`#${fieldId(key)}`}
                    onClick={(event) => {
                      event.preventDefault();
                      document.getElementById(fieldId(key))?.focus();
                    }}
                    className="underline underline-offset-4"
                  >
                    {message(key)}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-[clamp(20px,4vw,48px)] gap-y-6 max-[900px]:grid-cols-1">
        {fields.map(({ key, required }) => {
          const { min, max } = rangeOf(key);
          return (
            <div key={key} className="grid grid-cols-[84px_minmax(0,1fr)] items-start gap-4 rounded-3xl border-[1.5px] border-dashed border-coal/35 p-4">
              <MeasureDiagram measurement={key} className="w-full text-coal" />
              <Field
                id={fieldId(key)}
                label={required ? t(`fields.${key}.label`) : `${t(`fields.${key}.label`)} (${t('optional')})`}
                hint={t(`fields.${key}.how`)}
                error={message(key)}
              >
                {(aria) => (
                  <span className="flex items-center gap-2">
                    <input
                      {...aria}
                      name={key}
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      dir="ltr"
                      value={inputs[key] ?? ''}
                      placeholder={`${min}–${max}`}
                      onChange={(event) => {
                        setMeasurement(key, event.target.value);
                        if (problems[key]) settle(key, event.target.value, required);
                      }}
                      onBlur={(event) => settle(key, event.target.value, required)}
                      className={`${controlClass} rtl:text-end`}
                    />
                    <span className="text-muted">{t('unit')}</span>
                  </span>
                )}
              </Field>
            </div>
          );
        })}
      </div>

      <StepNav onBack={() => setStep('start')} onNext={proceed} />

      <ConfirmDialog
        open={rebuild !== null}
        title={t('rebuildTitle')}
        body={t('rebuildBody')}
        confirmLabel={t('rebuildConfirm')}
        cancelLabel={t('rebuildKeep')}
        onCancel={() => {
          // Keeping the design means keeping the numbers it was built from.
          if (design) setMeasurements(inputsFromMeasurements(design.measurements));
          setProblems({});
          setRebuild(null);
        }}
        onConfirm={() => {
          if (rebuild) {
            build(rebuild);
            setStep('design');
          }
          setRebuild(null);
        }}
      />
    </div>
  );
}
