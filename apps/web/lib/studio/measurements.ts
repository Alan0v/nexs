import {
  SIZE_PRESETS,
  TEMPLATES,
  measurementsSchema,
  type MeasurementKey,
  type Measurements,
  type TemplateId,
} from '@nexs/stitch';

export type SizeName = keyof typeof SIZE_PRESETS;
export const SIZE_NAMES = Object.keys(SIZE_PRESETS) as SizeName[];

/** Measurements as typed: text, so half-typed numbers and empty optional fields survive. */
export type MeasurementInputs = Partial<Record<MeasurementKey, string>>;

export const MEASUREMENT_KEYS: readonly MeasurementKey[] = ['chest', 'length', 'sleeve', 'waist', 'hips', 'head'];

export type MeasurementField = { key: MeasurementKey; required: boolean };

/** The inputs to show for a garment: what it requires, then the optional fit measurements. */
export function fieldsFor(templateId: TemplateId): MeasurementField[] {
  const { requires } = TEMPLATES[templateId];
  if (requires.length === 0) return [];
  const optional: MeasurementKey[] = requires.includes('chest') ? ['waist', 'hips'] : [];
  return [...requires.map((key) => ({ key, required: true })), ...optional.map((key) => ({ key, required: false }))];
}

/** The measurements of a built design that its garment asks for, in form order. */
export function shownMeasurements(templateId: TemplateId, measurements: Measurements): { key: MeasurementKey; value: number }[] {
  return fieldsFor(templateId).flatMap(({ key }) => (measurements[key] === undefined ? [] : [{ key, value: measurements[key] }]));
}

/** The text a size chip puts in the fields. */
export function inputsFromPreset(size: SizeName): MeasurementInputs {
  const { chest, length, sleeve, head } = SIZE_PRESETS[size];
  return { chest: String(chest), length: String(length), sleeve: String(sleeve), head: String(head) };
}

/** A built design's measurements back as form text. */
export function inputsFromMeasurements(measurements: Measurements): MeasurementInputs {
  const inputs: MeasurementInputs = {};
  for (const key of MEASUREMENT_KEYS) {
    const value = measurements[key];
    if (value !== undefined) inputs[key] = String(value);
  }
  return inputs;
}

/** The chip to show as chosen: the size whose numbers are exactly what is in the fields. */
export function presetMatching(inputs: MeasurementInputs, templateId: TemplateId): SizeName | null {
  const keys = fieldsFor(templateId).filter((f) => f.required).map((f) => f.key);
  return (
    SIZE_NAMES.find((size) => {
      const preset = SIZE_PRESETS[size];
      return keys.every((key) => key in preset && Number(inputs[key]) === preset[key as keyof typeof preset]);
    }) ?? null
  );
}

/** The accepted range of one measurement, read from the same schema the server uses. */
export function rangeOf(key: MeasurementKey): { min: number; max: number } {
  const field = measurementsSchema.shape[key];
  const number = 'unwrap' in field ? field.unwrap() : field;
  return { min: number.minValue ?? 0, max: number.maxValue ?? 0 };
}

/** Arabic-Indic and Persian digits and a decimal comma, as people type them, to a number. */
export function parseCm(text: string): number {
  const ascii = text
    .trim()
    .replace(/[٠-٩۰-۹]/g, (d) => String((d.codePointAt(0)! & 0xf) % 10))
    .replace(/[,٫]/g, '.');
  return ascii === '' ? NaN : Number(ascii);
}

export type MeasurementProblem = 'required' | 'number' | 'range';

export type MeasurementCheck = {
  problems: Partial<Record<MeasurementKey, MeasurementProblem>>;
  /** The validated measurements, or null while any input has a problem. */
  value: Measurements | null;
};

export function checkField(key: MeasurementKey, text: string, required: boolean): MeasurementProblem | null {
  if (text.trim() === '') return required ? 'required' : null;
  const n = parseCm(text);
  if (!Number.isFinite(n)) return 'number';
  const { min, max } = rangeOf(key);
  return n < min || n > max ? 'range' : null;
}

/**
 * Validates the shown inputs. The schema always wants a chest and a length, so a garment that does
 * not ask for them (a beanie, a tote) gets the middle size's numbers, which its grid ignores.
 */
export function checkMeasurements(templateId: TemplateId, inputs: MeasurementInputs): MeasurementCheck {
  const fields = fieldsFor(templateId);
  const problems: MeasurementCheck['problems'] = {};
  const value: Partial<Record<MeasurementKey, number>> = { chest: SIZE_PRESETS.M.chest, length: SIZE_PRESETS.M.length };
  for (const { key, required } of fields) {
    const text = inputs[key] ?? '';
    const problem = checkField(key, text, required);
    if (problem) problems[key] = problem;
    else if (text.trim() !== '') value[key] = parseCm(text);
  }
  if (Object.keys(problems).length) return { problems, value: null };
  const parsed = measurementsSchema.safeParse(value);
  return { problems, value: parsed.success ? parsed.data : null };
}

/** Whether two sets of measurements would build the same grid. */
export function sameMeasurements(a: Measurements, b: Measurements): boolean {
  return MEASUREMENT_KEYS.every((key) => a[key] === b[key]);
}
