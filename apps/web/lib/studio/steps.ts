import { TEMPLATES, type TemplateId } from '@nexs/stitch';

export const STEP_IDS = ['start', 'measurements', 'design', 'photos', 'send'] as const;
export type StepId = (typeof STEP_IDS)[number];

export const isStepId = (value: unknown): value is StepId => STEP_IDS.some((id) => id === value);

/** A tote needs no measurements, so its flow skips that step. */
export function needsMeasurements(templateId: TemplateId | null): boolean {
  return templateId !== null && TEMPLATES[templateId].requires.length > 0;
}

/** The steps the shopper walks through for this garment, in order. */
export function stepsFor(templateId: TemplateId | null): StepId[] {
  return STEP_IDS.filter((id) => id !== 'measurements' || templateId === null || needsMeasurements(templateId));
}

/** The furthest step the shopper may be on: later steps need a garment, then a built design. */
export function furthestStep({ templateId, hasDesign }: { templateId: TemplateId | null; hasDesign: boolean }): StepId {
  if (!templateId) return 'start';
  return hasDesign ? 'send' : 'measurements';
}

/** Clamps a requested step (from a link or an old draft) to one that can be shown. */
export function reachableStep(requested: StepId, state: { templateId: TemplateId | null; hasDesign: boolean }): StepId {
  const steps = stepsFor(state.templateId);
  const limit = steps.indexOf(furthestStep(state));
  const wanted = steps.indexOf(requested);
  if (wanted < 0) return steps[Math.min(limit, 1)] ?? 'start';
  return steps[Math.min(wanted, limit)] ?? 'start';
}
